# E-commerce Orders Service

Microsserviço de gerenciamento de pedidos desenvolvido com arquitetura hexagonal (Ports & Adapters), implementando padrões avançados como Outbox Pattern para garantir não-perda de eventos e Dead Letter Queue para tratamento de falhas.

## 📋 Índice

- [Pré-requisitos](#pré-requisitos)
- [Instalação e Execução](#instalação-e-execução)
- [Stack Tecnológica](#stack-tecnológica)
- [Arquitetura](#arquitetura)
- [Cobertura de Testes](#cobertura-de-testes)
- [Principais Decisões Técnicas](#principais-decisões-técnicas)
- [API Documentation](#api-documentation)
- [Variáveis de Ambiente](#variáveis-de-ambiente)
- [Desenvolvimento Local](#desenvolvimento-local)

## 📦 Pré-requisitos

- **Docker** >= 20.10
- **Docker Compose** >= 2.0
- **Node.js** >= 18.x (para desenvolvimento local)
- **npm** >= 9.x

## 🚀 Instalação e Execução

### Execução Completa com Docker Compose

A forma mais simples de executar toda a aplicação:

```bash
# 1. Clone o repositório
git clone <repository-url>
cd ecommerce-orders

# 2. Crie o arquivo .env (opcional - valores padrão já configurados)
cp .env.example .env  # Edite conforme necessário

# 3. Suba todos os serviços
docker-compose up -d --build

# 4. Verifique os logs
docker-compose logs -f app

# 5. Acesse a aplicação
# API: http://localhost:3000
# Swagger: http://localhost:3000/docs
# RabbitMQ Management: http://localhost:15672 (admin/admin)
```

### Comandos Úteis

```bash
# Parar todos os serviços
docker-compose down

# Parar e remover volumes (limpar dados)
docker-compose down -v

# Ver logs em tempo real
docker-compose logs -f

# Ver logs de um serviço específico
docker-compose logs -f app
docker-compose logs -f mongo
docker-compose logs -f rabbitmq

# Verificar status dos serviços
docker-compose ps

# Rebuild após mudanças no código
docker-compose up -d --build app
```

### Execução Local (Desenvolvimento)

Para desenvolvimento com hot-reload, você pode rodar apenas MongoDB e RabbitMQ no Docker e o servidor Node.js localmente:

```bash
# 1. Suba apenas MongoDB e RabbitMQ
npm run dev:services
# ou: docker-compose up -d mongo rabbitmq

# 2. Instale dependências (se ainda não instalou)
npm install

# 3. Configure variáveis de ambiente
# MONGO_URI=mongodb://localhost:27017/ecommerce_orders
# RABBITMQ_URI=amqp://admin:admin@localhost:5672

# 4. Execute o servidor com hot-reload
npm run dev

# 5. Para parar os serviços Docker
npm run dev:down
# ou: docker-compose stop mongo rabbitmq
```

## 🛠️ Stack Tecnológica

### Backend

- **Runtime**: Node.js 18
- **Framework**: Express.js 5.2
- **Linguagem**: TypeScript 5.9
- **Banco de Dados**: MongoDB 7 (com Mongoose ODM)
- **Message Broker**: RabbitMQ 3.12

### Autenticação & Validação

- **JWT**: jsonwebtoken 9.0
- **Validação**: Zod 4.1

### Documentação

- **API Docs**: Swagger/OpenAPI 3.0
  - swagger-jsdoc
  - swagger-ui-express

### Logging

- **Logger**: Pino 10.1
  - Estruturado e performático
  - Suporte a diferentes níveis (debug, info, warn, error)

### Testes

- **Framework**: Jest 30.2
- **TypeScript Support**: ts-jest 29.4
- **HTTP Testing**: Supertest 7.1

### Ferramentas de Desenvolvimento

- **Hot Reload**: tsx 4.21
- **Build**: TypeScript Compiler

### Infraestrutura

- **Containerização**: Docker & Docker Compose
- **Orquestração**: (Pronto para Kubernetes)

## 🏗️ Arquitetura

### Diagrama de Arquitetura

O diagrama completo está disponível em `docs/architecture-diagram.drawio` e pode ser visualizado no [Draw.io](https://app.diagrams.net/).

![Diagrama de Arquitetura](docs/architecture-diagram.drawio)

**Como visualizar:**

1. Acesse [app.diagrams.net](https://app.diagrams.net/)
2. Abra o arquivo `docs/architecture-diagram.drawio`
3. Veja também a documentação detalhada em [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

### Arquitetura Hexagonal (Ports & Adapters)

O projeto segue os princípios da Arquitetura Hexagonal, separando claramente:

#### Portas Primárias (Driving Ports - Entrada)

- **HTTP Adapter**: Recebe requisições REST
  - Routes (`order.routes.ts`)
  - Controllers (`order.controller.ts`)
  - Middlewares (Auth, Validation)

#### Core da Aplicação

- **Use Cases**: Lógica de negócio isolada
  - `CreateOrderUseCase`
  - `UpdateOrderStatusUseCase`
  - `GetOrderByIdUseCase`
  - `ListOrdersUseCase`
- **Domain Entities**: Entidades de domínio
- **Business Rules**: Regras de negócio

#### Portas Secundárias (Driven Ports - Saída)

- **IOrderRepository**: Interface para persistência
- **IOutboxRepository**: Interface para eventos

#### Adaptadores Secundários (Driven Adapters)

- **Database Adapter**: Implementação MongoDB
- **Messaging Adapter**: Implementação RabbitMQ

### Fluxo de Dados

```
Cliente HTTP
    ↓
Load Balancer (Nginx/HAProxy)
    ↓
API Instance (Express)
    ↓
HTTP Adapter (Routes/Controller)
    ↓
Application Core (Use Cases)
    ↓
Repository Port (Interface)
    ↓
Database Adapter (MongoDB)
    ↓
MongoDB
```

### Comunicação entre Microsserviços

A comunicação é assíncrona via **RabbitMQ** usando o padrão **Outbox Pattern**:

1. **Criação de Pedido**:

   - Pedido salvo no MongoDB
   - Evento salvo na Outbox (mesma transação)
   - OutboxWorker processa e publica no RabbitMQ
   - Outros serviços consomem eventos

2. **Eventos Publicados**:

   - `order.created`: Quando pedido é criado
   - `order.updated`: Quando status é atualizado

3. **Serviços Consumidores**:
   - Payment Service: Processa pagamento
   - Inventory Service: Gerencia estoque
   - Notification Service: Envia notificações

### Outbox Pattern

Implementado para garantir **não-perda de eventos**:

- Eventos salvos na tabela `Outbox` dentro da mesma transação
- `OutboxWorker` processa eventos em background
- Retry automático com limite configurável
- Dead Letter Queue para eventos que falharam após múltiplas tentativas

## 📊 Cobertura de Testes

### Status Atual

```
Test Suites: 5 passed
Tests:       36 passed
Coverage:    Em progresso
```

### Estrutura de Testes

Os testes estão organizados seguindo a estrutura de pastas do projeto:

```
src/modules/orders/
├── application/
│   └── __tests__/
│       ├── create-order.usecase.test.ts
│       ├── update-order-status.usecase.test.ts
│       ├── get-order-by-id.usecase.test.ts
│       └── list-orders.usecase.test.ts
└── infra/
    └── db/
        └── __tests__/
            └── order.repository.mongo.test.ts
```

### Executar Testes

```bash
# Executar todos os testes
npm test

# Executar com cobertura
npm run test:coverage

# Modo watch (desenvolvimento)
npm run test:watch

# Executar teste específico
npm test create-order.usecase.test.ts
```

### Tipos de Testes

1. **Unitários**: Use Cases isolados com mocks
2. **Integração**: Repositórios com banco de dados
3. **E2E**: Rotas HTTP completas (a implementar)

## 🎯 Principais Decisões Técnicas

### 1. Arquitetura Hexagonal

**Decisão**: Implementar arquitetura hexagonal (Ports & Adapters)

**Motivo**:

- Desacoplamento entre lógica de negócio e infraestrutura
- Facilita testes unitários com mocks
- Permite trocar implementações (ex: MongoDB → PostgreSQL) sem afetar o core
- Segue princípios SOLID, especialmente Dependency Inversion

**Benefícios**:

- Código mais testável e manutenível
- Regras de negócio isoladas
- Flexibilidade para mudanças de tecnologia

### 2. Outbox Pattern

**Decisão**: Implementar Outbox Pattern para eventos

**Motivo**:

- Garante que eventos não sejam perdidos
- Atomicidade: pedido e evento salvos na mesma transação
- Consistência eventual entre serviços

**Implementação**:

- Tabela `Outbox` no MongoDB
- `OutboxWorker` processa eventos assincronamente
- Transações MongoDB garantem atomicidade

### 3. Dead Letter Queue (DLQ)

**Decisão**: Implementar DLQ para eventos que falharam

**Motivo**:

- Eventos que falharam após múltiplas tentativas precisam ser analisados
- Permite recuperação manual de eventos críticos
- Facilita diagnóstico de problemas

**Configuração**:

- `OUTBOX_MAX_RETRIES`: Máximo de tentativas (padrão: 3)
- Eventos excedendo limite são enviados para DLQ

### 4. TypeScript Strict Mode

**Decisão**: Usar TypeScript com modo strict ativado

**Motivo**:

- Previne erros em tempo de compilação
- Melhora qualidade e manutenibilidade do código
- Facilita refatoração

**Configurações**:

- `strict: true`
- `noUncheckedIndexedAccess: true`
- `exactOptionalPropertyTypes: true`

### 5. Validação com Zod

**Decisão**: Usar Zod para validação de schemas

**Motivo**:

- Validação em runtime e compile-time
- Type-safe schemas
- Integração fácil com Express

### 6. Logging Estruturado (Pino)

**Decisão**: Usar Pino para logging

**Motivo**:

- Alta performance (um dos loggers mais rápidos)
- Logs estruturados (JSON)
- Facilita integração com ferramentas de observabilidade
- Suporte a diferentes níveis de log

### 7. MongoDB com Transações

**Decisão**: Usar transações MongoDB para operações atômicas

**Motivo**:

- Garante atomicidade entre pedido e evento
- Suporta replicação e sharding
- Consistência de dados

### 8. RabbitMQ com Topic Exchange

**Decisão**: Usar Topic Exchange no RabbitMQ

**Motivo**:

- Flexibilidade no routing de mensagens
- Padrão wildcard (`order.*`)
- Facilita escalabilidade e adição de novos consumidores

### 9. Docker Multi-stage Build

**Decisão**: Usar multi-stage build no Dockerfile

**Motivo**:

- Imagem final menor (apenas runtime)
- Build otimizado
- Separação de dependências de desenvolvimento

### 10. Testes com Jest

**Decisão**: Usar Jest como framework de testes

**Motivo**:

- Bom suporte a TypeScript (ts-jest)
- Mocking poderoso
- Cobertura integrada
- Comunidade ativa

## 📚 API Documentation

A documentação completa da API está disponível via Swagger:

**Acesse**: http://localhost:3000/docs

### Endpoints Principais

#### Criar Pedido

```http
POST /orders
Authorization: Bearer <token>
Content-Type: application/json

{
  "customerId": "customer-123",
  "items": [
    {
      "productId": "product-1",
      "quantity": 2,
      "unitPrice": 10.50
    }
  ]
}
```

#### Listar Pedidos por Cliente

```http
GET /orders/customer/{customerId}
Authorization: Bearer <token>
```

#### Buscar Pedido por ID

```http
GET /orders/{id}
Authorization: Bearer <token>
```

#### Atualizar Status do Pedido

```http
PATCH /orders/{id}/status
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "EM_PROCESSAMENTO"
}
```

## ⚙️ Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
# Servidor
PORT=3000
NODE_ENV=development

# Banco de Dados
MONGO_URI=mongodb://localhost:27017/ecommerce_orders

# JWT
JWT_SECRET=super_secret_key_please_change
JWT_EXPIRES_IN=1h

# RabbitMQ
RABBITMQ_URI=amqp://admin:admin@localhost:5672
RABBITMQ_ORDERS_EXCHANGE=orders.exchange
RABBITMQ_DLQ_EXCHANGE=orders.dlq.exchange

# Outbox Worker
OUTBOX_POLL_INTERVAL_MS=5000
OUTBOX_BATCH_SIZE=10
OUTBOX_MAX_RETRIES=3

# Logging
LOG_LEVEL=debug
```

## 🔧 Desenvolvimento Local

### Estrutura do Projeto

```
ecommerce-orders/
├── src/
│   ├── modules/
│   │   └── orders/
│   │       ├── application/          # Use Cases (Core)
│   │       ├── domain/               # Entities & Interfaces
│   │       └── infra/                # Adapters
│   │           ├── db/               # Database Adapter
│   │           ├── http/             # HTTP Adapter
│   │           └── messaging/        # Messaging Adapter
│   ├── core/                         # Shared code
│   ├── config/                       # Configuration
│   ├── app.ts                        # Express app
│   └── server.ts                     # Server bootstrap
├── docs/                             # Documentation
├── docker-compose.yml
├── Dockerfile
└── package.json
```

### Comandos Disponíveis

```bash
# Desenvolvimento
npm run dev              # Servidor com hot-reload (tsx)
npm run dev:services     # Subir apenas MongoDB e RabbitMQ
npm run dev:down         # Parar serviços Docker

# Build
npm run build            # Compilar TypeScript
npm start                # Rodar versão compilada

# Testes
npm test                 # Executar testes
npm run test:watch       # Modo watch
npm run test:coverage    # Com cobertura
```

### Hot Reload

O projeto usa `tsx` para hot-reload durante desenvolvimento:

- Mudanças em arquivos `.ts` são detectadas automaticamente
- Servidor reinicia automaticamente
- Sem necessidade de rebuild

## 🔒 Segurança

- **JWT Authentication**: Todos os endpoints protegidos
- **Validação de Input**: Schemas Zod para todas as entradas
- **Connection Pooling**: MongoDB com pool configurado
- **Environment Variables**: Sensíveis dados via `.env`

## 📈 Escalabilidade

A aplicação foi projetada para escalar horizontalmente:

- **Stateless API**: Instâncias podem ser replicadas
- **Load Balancer**: Distribuição de carga
- **MongoDB Replica Set**: Alta disponibilidade e leituras distribuídas
- **RabbitMQ Cluster**: Alta disponibilidade para mensageria
- **Outbox Worker**: Pode rodar em processo separado

## 📖 Documentação Adicional

- [Arquitetura Detalhada](docs/ARCHITECTURE.md)
- [Guia do Diagrama](docs/DIAGRAM-GUIDE.md)
- [Guia de Desenvolvimento Local](DEV.md)

## 🤝 Contribuindo

1. Crie uma branch para sua feature
2. Faça commit das mudanças
3. Execute os testes: `npm test`
4. Envie um Pull Request

## 📝 Licença

ISC

---

**Desenvolvido com** ❤️ **usando Arquitetura Hexagonal e Clean Architecture**
