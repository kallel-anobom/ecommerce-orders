# Guia do Diagrama de Arquitetura

## Como Visualizar o Diagrama

### Opção 1: Draw.io (Recomendado)

1. Acesse [app.diagrams.net](https://app.diagrams.net/) ou [draw.io](https://draw.io/)
2. Clique em **File → Open From → Device**
3. Selecione o arquivo `docs/architecture-diagram.drawio`
4. O diagrama será carregado e você poderá editar

### Opção 2: VS Code Extension

1. Instale a extensão **Draw.io Integration** no VS Code
2. Abra o arquivo `docs/architecture-diagram.drawio`
3. O diagrama será renderizado diretamente no VS Code

### Opção 3: Excalidraw

1. Acesse [excalidraw.com](https://excalidraw.com/)
2. Use o diagrama como referência para recriar manualmente
3. Exporte como PNG ou SVG

## Componentes do Diagrama

### 1. Camada de Entrada

- **Load Balancer**: Distribui requisições entre instâncias
- **API Instances (1, 2, 3)**: Múltiplas réplicas do serviço

### 2. Arquitetura Hexagonal

#### Portas Primárias (Driving Ports)

- **HTTP Adapter**: Recebe e valida requisições HTTP

#### Core da Aplicação

- **Application Core**: Contém lógica de negócio e use cases

#### Portas Secundárias (Driven Ports)

- **Repository Ports**: Interfaces para persistência

#### Adaptadores Secundários (Driven Adapters)

- **Database Adapter**: Implementação MongoDB
- **Messaging Adapter**: Implementação RabbitMQ

### 3. Camada de Dados

- **MongoDB Primary**: Instância principal (escritas)
- **MongoDB Replicas**: Instâncias de leitura

### 4. Camada de Mensageria

- **Outbox Worker**: Processa eventos da outbox
- **RabbitMQ Cluster**: Exchange e routing de mensagens

### 5. Outros Microsserviços

- **Payment Service**: Consome eventos de pedidos
- **Inventory Service**: Gerencia estoque
- **Notification Service**: Envia notificações

## Fluxos Representados

### Fluxo de Requisição HTTP

```
Cliente → Load Balancer → API Instance → HTTP Adapter → Core → Database Adapter → MongoDB
```

### Fluxo de Eventos (Outbox Pattern)

```
Core → Outbox Repository → MongoDB Outbox → Outbox Worker → Messaging Adapter → RabbitMQ → Outros Microsserviços
```

### Fluxo de Dados

```
API (HTTP) → Adapter → Core (Business Logic) → Port Interface → Adapter → DB (MongoDB)
```

## Legenda de Cores

- **Azul**: Load Balancer e infraestrutura
- **Amarelo**: API Layer e Workers
- **Verde**: Core Business Logic e MongoDB
- **Roxo**: Portas Primárias (HTTP)
- **Laranja**: Adaptadores Secundários
- **Rosa**: Outros Microsserviços
- **Cinza**: RabbitMQ e mensageria

## Personalização

Você pode editar o diagrama para:

- Adicionar mais instâncias da API
- Incluir mais microsserviços
- Detalhar componentes internos
- Adicionar métricas e monitoramento
- Incluir segurança e autenticação

## Exportação

Para exportar como imagem:

1. No Draw.io: **File → Export as → PNG/SVG/PDF**
2. Escolha a qualidade e tamanho
3. Salve o arquivo

Para uso em documentação, recomenda-se:

- **PNG**: Para inclusão em documentos
- **SVG**: Para web (escalável)
- **PDF**: Para impressão
