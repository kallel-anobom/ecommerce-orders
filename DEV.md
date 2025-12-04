# Desenvolvimento Local

Este guia mostra como rodar o projeto em modo de desenvolvimento, com apenas MongoDB e RabbitMQ no Docker e o servidor Node.js rodando localmente.

## Pré-requisitos

- Node.js instalado
- Docker e Docker Compose instalados

## Configuração Inicial

1. **Criar arquivo `.env` na raiz do projeto** (opcional, valores padrão já configurados):

```env
PORT=3000
MONGO_URI=mongodb://localhost:27017/ecommerce
RABBITMQ_URI=amqp://admin:admin@localhost:5672
JWT_SECRET=super_secret_key
JWT_EXPIRES_IN=1h
```

## Comandos de Desenvolvimento

### 1. Subir apenas MongoDB e RabbitMQ

```bash
npm run dev:services
```

Ou manualmente:
```bash
docker-compose up -d mongo rabbitmq
```

### 2. Rodar o servidor localmente

```bash
npm run dev
```

O servidor estará rodando em `http://localhost:3000`

### 3. Parar os serviços

```bash
npm run dev:down
```

Ou manualmente:
```bash
docker-compose stop mongo rabbitmq
```

## Acessos

- **API**: http://localhost:3000
- **Swagger**: http://localhost:3000/docs
- **MongoDB**: mongodb://localhost:27017
- **RabbitMQ Management**: http://localhost:15672 (admin/admin)

## Rodar tudo no Docker (modo produção)

Para rodar tudo no Docker, descomente o serviço `app` no `docker-compose.yml` e rode:

```bash
docker-compose up -d --build
```

