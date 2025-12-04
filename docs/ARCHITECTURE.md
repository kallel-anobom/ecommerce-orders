# Arquitetura do Serviço de Pedidos (E-commerce Orders)

## Visão Geral

Este documento descreve a arquitetura do serviço de pedidos, incluindo comunicação entre microsserviços, troca de mensagens via RabbitMQ, fluxo de dados, arquitetura hexagonal e estratégia de escalabilidade.

## 1. Arquitetura Hexagonal (Ports & Adapters)

### Portas Primárias (Driving Ports - Entrada)

- **HTTP Adapter**: Recebe requisições HTTP/REST
  - `src/modules/orders/infra/http/order.routes.ts`
  - `src/modules/orders/infra/http/order.controller.ts`
  - Responsável por validar requisições, autenticação e transformar dados HTTP em objetos de domínio

### Core da Aplicação (Business Logic)

- **Use Cases** (Casos de Uso):
  - `CreateOrderUseCase`: Cria novo pedido e salva evento na outbox
  - `UpdateOrderStatusUseCase`: Atualiza status do pedido
  - `GetOrderByIdUseCase`: Busca pedido por ID
  - `ListOrdersByCustomerUseCase`: Lista pedidos de um cliente
- **Domain Entities**:
  - `Order`: Entidade de domínio do pedido
  - `OrderStatus`: Enum com estados do pedido
- **Business Rules**:
  - Validações de transição de status
  - Cálculo de totais
  - Regras de negócio

### Portas Secundárias (Driven Ports - Saída)

- **IOrderRepository**: Interface para persistência de pedidos
- **IOutboxRepository**: Interface para persistência de eventos na outbox

### Adaptadores Secundários (Driven Adapters)

- **Database Adapter**:

  - `MongoOrderRepository`: Implementação MongoDB do repositório de pedidos
  - `MongoOutboxRepository`: Implementação MongoDB do repositório de outbox
  - `Transaction Handler`: Gerencia transações MongoDB

- **Messaging Adapter**:
  - `OrderPublisher`: Publica eventos no RabbitMQ
  - `OrderConsumer`: Consome eventos do RabbitMQ

## 2. Fluxo de Dados: API → Core → DB

### Fluxo de Criação de Pedido

```
1. Cliente HTTP → Load Balancer → API Instance
   ↓
2. HTTP Adapter (order.routes.ts)
   - Valida autenticação (JWT)
   - Valida schema de entrada
   - Chama Controller
   ↓
3. OrderController.createOrder()
   - Extrai dados da requisição
   - Chama Use Case
   ↓
4. CreateOrderUseCase.execute()
   - Valida regras de negócio
   - Calcula total do pedido
   - Inicia transação MongoDB
   ↓
5. MongoOrderRepository.createWithSession()
   - Persiste pedido no MongoDB (transação ativa)
   ↓
6. MongoOutboxRepository.save()
   - Salva evento "order.created" na outbox (mesma transação)
   ↓
7. Commit da Transação
   - Garante atomicidade: pedido + evento salvos juntos
   ↓
8. Retorna resposta HTTP 201 com pedido criado
```

### Fluxo de Atualização de Status

```
1. API → HTTP Adapter → Controller
   ↓
2. UpdateOrderStatusUseCase.execute()
   - Valida transição de status
   - Atualiza pedido no MongoDB
   - Salva evento "order.updated" na outbox
   ↓
3. Retorna resposta HTTP 200
```

## 3. Comunicação via RabbitMQ

### Outbox Pattern

O serviço utiliza o **Outbox Pattern** para garantir que eventos não sejam perdidos:

1. **Salvamento de Eventos**:

   - Eventos são salvos na tabela `Outbox` dentro da mesma transação do pedido
   - Garante atomicidade: pedido e evento salvos juntos

2. **Processamento Assíncrono**:

   - `OutboxWorker` roda como processo em background
   - Faz polling periódico na tabela Outbox (configurável via `OUTBOX_POLL_INTERVAL_MS`)
   - Processa eventos não publicados em lotes (`OUTBOX_BATCH_SIZE`)

3. **Publicação**:

   - Lê eventos não publicados
   - Publica no RabbitMQ via `OrderPublisher`
   - Marca evento como publicado após sucesso

4. **Retry e Dead Letter Queue**:
   - Se publicação falhar, incrementa `retryCount`
   - Após `maxRetries` (padrão: 3), envia para Dead Letter Queue
   - DLQ permite análise manual de eventos que falharam

### Estrutura do RabbitMQ

**Exchange**: `orders.exchange` (tipo: topic)

**Routing Keys**:

- `order.created`: Evento de criação de pedido
- `order.updated`: Evento de atualização de status
- `order.*.dlq`: Dead Letter Queue para eventos falhos

**Filas** (criadas pelos serviços consumidores):

- Cada microsserviço cria sua própria fila e faz bind com routing keys específicas

### Mensagens Publicadas

#### order.created

```json
{
  "orderId": "string",
  "customerId": "string",
  "totalAmount": 0,
  "status": "CRIADO",
  "items": [...],
  "createdAt": "ISO_DATE"
}
```

#### order.updated

```json
{
  "orderId": "string",
  "customerId": "string",
  "totalAmount": 0,
  "status": "ENVIADO",
  "previousStatus": "EM_PROCESSAMENTO",
  "items": [...],
  "updatedAt": "ISO_DATE"
}
```

## 4. Comunicação com Outros Microsserviços

### Microsserviços que Consomem Eventos

1. **Payment Service**:

   - Consome: `order.created`
   - Ação: Processa pagamento do pedido

2. **Inventory Service**:

   - Consome: `order.created`, `order.updated`
   - Ação: Reserva/libera estoque conforme status

3. **Notification Service**:
   - Consome: `order.*` (wildcard)
   - Ação: Envia notificações (email, SMS, push) ao cliente

### Padrão de Comunicação

- **Assíncrono via RabbitMQ**: Todos os eventos são publicados de forma assíncrona
- **Event-Driven Architecture**: Serviços são desacoplados via eventos
- **Eventual Consistency**: Garantia de consistência eventual entre serviços

## 5. Estratégia de Escalabilidade

### Horizontal Scaling

1. **Load Balancer**:

   - Nginx ou HAProxy na frente
   - Distribui requisições entre múltiplas instâncias
   - Health checks para detectar instâncias indisponíveis

2. **Múltiplas Instâncias da API**:

   - 3+ instâncias do serviço de pedidos
   - Cada instância independente (stateless)
   - Compartilham o mesmo MongoDB e RabbitMQ

3. **MongoDB Replica Set**:

   - **Primary**: Aceita escritas
   - **Replicas**: Apenas leituras (read preference)
   - Replicação automática para alta disponibilidade

4. **RabbitMQ Cluster**:
   - Múltiplos nós RabbitMQ
   - Alta disponibilidade e distribuição de carga

### Escalabilidade de Componentes

| Componente    | Estratégia                | Observações                            |
| ------------- | ------------------------- | -------------------------------------- |
| API Instances | Horizontal (N instâncias) | Stateless, fácil escalar               |
| MongoDB       | Vertical + Replicação     | Read replicas para distribuir leituras |
| RabbitMQ      | Cluster                   | Alta disponibilidade                   |
| Outbox Worker | Pode rodar separadamente  | Processo dedicado para publicação      |

### Configurações de Escala

```env
# Número de instâncias pode ser controlado via orquestração (K8s, Docker Swarm)
REPLICAS=3

# Configuração do worker
OUTBOX_POLL_INTERVAL_MS=5000
OUTBOX_BATCH_SIZE=10
OUTBOX_MAX_RETRIES=3
```

## 6. Portas e Adaptadores - Mapeamento

### Portas Primárias (Input)

```
HTTP/REST → HTTP Adapter → Controller → Use Case
```

### Portas Secundárias (Output)

```
Use Case → Repository Interface → Database Adapter → MongoDB
Use Case → Outbox Repository → Outbox Worker → Messaging Adapter → RabbitMQ
```

### Benefícios da Arquitetura Hexagonal

1. **Desacoplamento**: Core não conhece detalhes de implementação
2. **Testabilidade**: Fácil mockar adaptadores
3. **Flexibilidade**: Trocar MongoDB por PostgreSQL apenas trocando adaptador
4. **Manutenibilidade**: Regras de negócio isoladas da infraestrutura

## 7. Padrões Implementados

- ✅ **Hexagonal Architecture** (Ports & Adapters)
- ✅ **Outbox Pattern** (Event Sourcing pattern para garantir não-perda de eventos)
- ✅ **Repository Pattern** (Abstração de persistência)
- ✅ **Use Case Pattern** (Casos de uso isolados)
- ✅ **Dependency Inversion Principle** (DIP)
- ✅ **Event-Driven Architecture** (EDA)

## 8. Monitoramento e Observabilidade

### Logs

- Pino logger com níveis configuráveis
- Logs estruturados para facilitar análise

### Health Checks

- `/health` endpoint para verificação de saúde
- Health checks configurados no Docker Compose

### Métricas Importantes

- Eventos publicados vs falhados
- Tempo de processamento do OutboxWorker
- Taxa de retry
- Eventos na Dead Letter Queue

## 9. Segurança

- **Autenticação JWT**: Todos os endpoints protegidos
- **Validação de Entrada**: Schemas Zod para validação
- **Transações**: Garantem consistência de dados
- **Connection Pooling**: MongoDB com pool configurado

## 10. Deployment

### Docker Compose (Desenvolvimento)

```bash
docker-compose up -d
```

### Kubernetes (Produção sugerido)

- Deployment com múltiplas réplicas
- Service com LoadBalancer
- StatefulSet para MongoDB
- ConfigMaps para configurações
- Secrets para credenciais

---

**Última atualização**: 2024-12-04
