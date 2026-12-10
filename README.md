# Nest Template

Template de API com NestJS, Prisma e autenticação JWT, organizado para servir como base de projetos multi-tenant em um único banco PostgreSQL, com um schema por tenant.

## Visão geral

Este projeto foi estruturado para separar bem:

- bootstrap da aplicação
- infraestrutura compartilhada
- contratos e implementações de acesso a dados
- regras de negócio por módulo
- camada HTTP

A ideia é que novos domínios sigam o mesmo desenho usado aqui em `tenants` e `users`.

## Arquitetura

O projeto está dividido em três blocos principais:

### `src/main.ts`

Ponto de entrada da aplicação.

Aqui ficam as decisões globais de runtime:

- criação da aplicação Nest
- `ValidationPipe`
- filtro global de exceções
- interceptor global de resposta
- prefixo global `/api`
- CORS

### `src/infrastructure`

Camada de infraestrutura transversal.

- `env/`: valida e expõe variáveis de ambiente
- `database/prisma/`: registra o `PrismaService` como provider global

Essa camada cuida de dependências técnicas, não de regra de negócio.

### `src/modules`

Camada modular da aplicação.

Cada domínio fica isolado no seu próprio módulo, com responsabilidades separadas em:

- `dtos/`: contrato de entrada e validação
- `entities/`: tipos e estruturas do domínio
- `repositories/`: contrato abstrato e implementação concreta
- `services/`: regra de negócio
- `http/`: controllers e rotas

Esse padrão ajuda a manter a aplicação previsível quando novos módulos forem adicionados.

### Padrão obrigatório de services e rotas

- cada arquivo deve conter apenas um service;
- cada service representa um único caso de uso e expõe somente o método
  público `execute`;
- helpers e regras puras compartilhadas devem ficar em arquivos próprios,
  normalmente em `utils/`;
- cada arquivo de controller deve conter apenas um controller;
- cada controller deve declarar uma única rota HTTP e um único handler;
- rotas diferentes, mesmo do mesmo domínio, devem possuir controllers
  separados.

Exemplo:

```text
src/modules/resources/
  http/
    create.resource.controller.ts
    find.resource.by.id.controller.ts
  services/
    create.resource.service.ts
    find.resource.by.id.service.ts
```

Cada controller delega sua rota ao `execute` do service correspondente.

## Estrutura de pastas

```text
src/
  common/
    decorators/
    domain/
    exceptions/
    interceptors/
    pagination/
    utils/
  infrastructure/
    database/
      prisma/
    env/
  lib/
    prisma.ts
  modules/
    auth/
    cryptography/
    tenants/
    users/
  app.module.ts
  main.ts

prisma/
  generated/
    public/
    tenant/
  public/
    migrations/
    schema.prisma
  tenant/
    migrations/
    schema.prisma
    schema.snapshot.prisma
  seeds/

Dockerfile
docker-compose.yml
.env.example
```

## Módulos atuais

### `auth`

Responsável pela autenticação.

Fluxo principal:

1. recebe `email` e `password`
2. busca o usuário pelo email globalmente único
3. utiliza o `tenantId` do próprio usuário para compor o JWT
4. compara a senha com `bcrypt`
5. emite um JWT com `sub`, `tenantId` e `role`

Também é o módulo que registra o `JwtAuthGuard` global.

### `tenants`

Responsável pela criação e consulta de tenants.

Hoje ele representa a base da estratégia multi-tenant e serve como dependência para outros módulos que precisem validar contexto organizacional.

### `users`

Responsável pelo CRUD de usuários.

As regras principais do módulo já nascem tenant-aware:

- criação depende de um tenant válido
- `email` é único em toda a base
- listagem paginada, busca, atualização e remoção usam `tenantId` do token
- a senha nunca é retornada na resposta

### `cryptography`

Centraliza abstrações e implementações de segurança:

- geração de hash
- comparação de hash
- geração de token

Isso evita acoplamento direto dos services a bibliotecas como `bcryptjs` e `@nestjs/jwt`.

## Fluxo de requisição

Em alto nível, as requisições seguem este caminho:

```text
Controller -> DTO -> Service -> Repository Contract -> Repository Implementation -> Prisma
```

Esse fluxo foi escolhido para:

- manter controllers finos
- concentrar regra de negócio em services
- permitir trocar implementação de repositório sem quebrar os módulos
- facilitar crescimento do código sem misturar transporte, domínio e persistência

## Multi-tenancy

O schema `public` registra os tenants e mantém `UserLocator`, com apenas e-mail, ID do tenant e ID do usuário. O e-mail continua globalmente único. No login, a API resolve o localizador e valida a senha com o registro `User` no schema do tenant, onde ficam o perfil, o hash da senha, o papel e a foto (`avatarUrl`).

As operações de usuários usam o schema correspondente ao `tenantId` do JWT. Criação, troca de e-mail e exclusão atualizam o usuário e o localizador na mesma transação PostgreSQL.

Cada tenant tem um schema PostgreSQL exclusivo. O nome é derivado do slug com um hash estável. Trate o slug como imutável. O cadastro provisiona o schema antes de registrar o tenant e o seed faz o mesmo para o tenant padrão. O usuário de banco da API precisa de permissão para criar schemas e executar as migrations locais.

Em módulos com dados locais, defina os modelos em `prisma/tenant/schema.prisma` e obtenha o client no repositório com `TenantPrismaService.forTenant(tenantId)`. Passe o `tenantId` do JWT ao repositório. O serviço resolve o schema pelo cadastro em `public` e exige um tenant ativo.

## Camada comum

`src/common` concentra elementos reutilizáveis da aplicação:

- exceções de domínio
- filtro global de erro
- interceptor de resposta
- serviço reutilizável de paginação
- decorators compartilhados
- utilitários auxiliares

Isso evita duplicação entre módulos e mantém o comportamento HTTP padronizado.

## Persistência com Prisma

- `prisma/public/schema.prisma` define o cadastro de tenants, o localizador de login e o registro de dispositivos de push. O `PrismaService` e os scripts em `src/lib/prisma.ts` usam o client público.
- `prisma/tenant/schema.prisma` define os modelos presentes em cada schema de tenant. A migration inicial de tenant cria `User` com `avatarUrl` e `Notification`. O executor mantém o histórico de migrations locais em `TenantMigration`.
- `pnpm prisma:generate` gera os dois clients em `prisma/generated`.
- O template mantém uma única migration `init` por schema. Incorpore mudanças ao SQL inicial correspondente e sincronize `prisma/tenant/schema.snapshot.prisma` quando o schema de tenant mudar.
- Projetos derivados podem criar migrations incrementais com `pnpm prisma:migrate --name <nome>` para `public` e `pnpm prisma:tenant:migration:create <nome>` para tenants.
- `pnpm db:migrate` aplica as migrations públicas, gera os clients e aplica as migrations privadas para todos os tenants cadastrados, inclusive os existentes e inativos. O comando deve ser executado a partir da raiz do projeto.
- `pnpm prisma:reset` apaga os schemas dos tenants cadastrados e recria o schema público e os dados de exemplo. É um comando destrutivo para desenvolvimento.

## Seed

O seed está em prisma/seeds/script.ts.

Ele cria ou atualiza:

- um tenant padrão `default`
- um usuário admin padrão dentro desse tenant

Isso facilita subir a base e testar autenticação imediatamente.

## Docker

O projeto também possui uma estrutura pronta para execução containerizada:

- Dockerfile para build da aplicação
- docker-compose.yml para orquestrar API + PostgreSQL

No fluxo Docker, a aplicação sobe executando:

1. migrations
2. seed
3. aplicação em modo produtivo

## Variáveis de ambiente

O arquivo base está em [.env.example](/Users/monnueryjunior/Projects/backend/nest-template/.env.example:1).

Variáveis principais:

- `DATABASE_URL`
- `JWT_SECRET`
- `PORT`
- `NODE_ENV`

## Como começar

### Local

As migrations iniciais pressupõem um banco vazio. Bancos que receberam as migrations anteriores têm um histórico diferente e precisam ser recriados para usar esta versão do template.

```bash
pnpm install
cp .env.example .env
pnpm db:migrate
pnpm prisma:seed
pnpm dev
```

### Docker

```bash
docker compose up --build
```

## Endpoints base

- `POST /api/tenants`
- `POST /api/users`
- `POST /api/auth/login`
- `GET /api/users?page=1&perPage=10`
- `GET /api/users/:id`
- `PUT /api/users/:id`
- `DELETE /api/users/:id`

## Notificações

O histórico fica no schema do tenant e cada consulta é limitada ao usuário do JWT. Os tokens Expo ficam em `public.PushDevice`, vinculados ao localizador da conta. Um token pertence a uma única conta por vez, inclusive quando o aparelho muda de tenant.

| Método e rota | Uso |
| --- | --- |
| `GET /api/mobile/notifications` | Histórico paginado com `page`, `perPage` e `since` (data inicial inclusiva em ISO 8601) |
| `GET /api/mobile/notifications/unread-count` | Retorna `data.count` para todas as notificações não lidas da conta |
| `PATCH /api/mobile/notifications/read-all` | Marca todas as notificações não lidas da conta, incluindo as de períodos fora do filtro. Retorna a quantidade alterada em `data.count` |
| `PATCH /api/mobile/notifications/:id/read` | Marca a notificação da conta como lida. É seguro repetir a chamada |
| `PUT /api/mobile/push-notifications/devices` | Registra ou transfere um token Expo. Corpo JSON `{ "token": "ExpoPushToken[...]" }` |
| `DELETE /api/mobile/push-notifications/devices` | Remove o token da conta atual. Usa o mesmo corpo JSON |

Importe `NotificationsModule` no módulo que produz o evento e injete `SendPushNotificationService`. Chame `execute({ tenantId, userIds, eventKey, title, body })` com os destinatários autorizados pelo caso de uso e uma chave estável do evento. O histórico também é gravado para usuários sem dispositivo registrado. Repetir o evento preserva um item por destinatário no histórico. Uma nova tentativa de envio pode gerar outro push.

O resultado informa quantos tickets a Expo aceitou ou recusou. O serviço remove tokens com ticket `DeviceNotRegistered`. Confirmação posterior de entrega via receipts fica a cargo do projeto consumidor. Se a segurança de push estiver ativa na Expo, configure `EXPO_ACCESS_TOKEN` no servidor. A tabela pública de dispositivos e o histórico de notificações fazem parte das migrations iniciais.

## Como expandir o template

Ao adicionar um novo domínio, a ideia é repetir o mesmo padrão:

1. criar o módulo
2. definir DTOs
3. definir contratos de repositório
4. implementar um service por caso de uso, expondo apenas `execute`
5. implementar um controller separado para cada rota HTTP
6. propagar `tenantId` para a persistência quando o domínio for multi-tenant

Isso mantém consistência entre os módulos e evita que a arquitetura se degrade conforme o projeto cresce.
