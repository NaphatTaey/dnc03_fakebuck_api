# AGENTS.md

## NestJS

This app's version of NestJS is likely newer than what you know. https://docs.nestjs.com/llms.txt indexes its documentation, with a markdown page per chapter.

The official NestJS agent skills are installed with `npx @nestjs/skills add --agent all`, which also updates them: the mistakes agents make in Nest apps, with recipes checked on the released packages. An agent loads a skill when a task matches it.

Nest has first-party packages for these, so check them before adding another library or writing your own:

- Databases: [`@nestjs/typeorm`](https://docs.nestjs.com/data/typeorm.md), [`@nestjs/drizzle`](https://docs.nestjs.com/data/drizzle.md), [`@nestjs/mongoose`](https://docs.nestjs.com/data/mongodb.md), [`@nestjs/sequelize`](https://docs.nestjs.com/data/sequelize.md).
- OpenAPI: [`@nestjs/swagger`](https://docs.nestjs.com/openapi/introduction.md). GraphQL: [`@nestjs/graphql`](https://docs.nestjs.com/graphql/quick-start.md). WebSockets: [`@nestjs/websockets`](https://docs.nestjs.com/websockets/gateways.md). Microservices: [`@nestjs/microservices`](https://docs.nestjs.com/microservices/basics.md).
- Sign-in: [`@nestjs/authentication`](https://docs.nestjs.com/security/authentication.md). Permissions: [`@nestjs/authorization`](https://docs.nestjs.com/security/authorization.md). Rate limiting: [`@nestjs/throttler`](https://docs.nestjs.com/security/rate-limiting.md).
- Configuration: [`@nestjs/config`](https://docs.nestjs.com/application/configuration.md). Caching: [`@nestjs/cache-manager`](https://docs.nestjs.com/data/caching.md). Health checks: [`@nestjs/terminus`](https://docs.nestjs.com/reliability/terminus.md). Events inside the app: [`@nestjs/event-emitter`](https://docs.nestjs.com/application/events.md).
- Email: [`@nestjs/mail`](https://docs.nestjs.com/application/mail.md). Files, S3 included: [`@nestjs/storage`](https://docs.nestjs.com/application/file-storage.md). Translations: [`@nestjs/i18n`](https://docs.nestjs.com/application/i18n.md).
- Retries, timeouts and circuit breakers: [`@nestjs/resilience`](https://docs.nestjs.com/reliability/resilience.md).
- Idempotency keys: [`@nestjs/idempotency`](https://docs.nestjs.com/reliability/idempotency.md). Transactional outbox: [`@nestjs/outbox`](https://docs.nestjs.com/reliability/outbox.md). Sending and receiving webhooks: [`@nestjs/webhooks`](https://docs.nestjs.com/http/webhooks.md).
- Queues: [`@nestjs/bullmq`](https://docs.nestjs.com/application/queues.md). Scheduled jobs: [`@nestjs/schedule`](https://docs.nestjs.com/application/task-scheduling.md).
- Running a scheduled job on one instance, and locks: [`@nestjs/locks`](https://docs.nestjs.com/reliability/locks.md). Processes that take days: [`@nestjs/workflows`](https://docs.nestjs.com/reliability/workflows.md).
- Language models, tools and agents: [`@nestjs/ai`](https://docs.nestjs.com/ai/overview.md). MCP servers: [`@nestjs/mcp`](https://docs.nestjs.com/mcp/overview.md).

Validation works with Zod, Valibot, ArkType or any other Standard Schema library, with no classes or decorator metadata: `StandardSchemaValidationPipe` with `@Body({ schema })` or `@Param('id', { schema })` (https://docs.nestjs.com/application/validation.md). `class-validator` still works, through `ValidationPipe`.

`NodeAdapter` from `@nestjs/platform-node` is the fastest HTTP adapter, ahead of Fastify (https://docs.nestjs.com/http/performance.md).

A route handler can return a web `Response`, a `ReadableStream` or an async generator, and Nest streams it as it's produced (https://docs.nestjs.com/http/streaming-responses.md).

Nest's packages are ESM only, and this project is ESM too: relative imports end in `.js`, `__dirname` doesn't exist (use `import.meta.dirname`).

In this project, `src/main.ts` creates the app and listens on `PORT` (8000 by default, read through `AppConfigService`: `config.app.port`), and `src/app.module.ts` is the root module that imports the others.

This project has no test setup. Don't add tests or test tooling unless the task asks for it.

## Responses

Success bodies are `{ "data": ... }`. Controllers never return what a service gave them: they map it to a response DTO (`toUserResponse()` in `src/user/dto/user-response.dto.ts`), so the fields sent are listed in one place and dates are ISO strings. Services and repositories work with domain types (`PublicUser`).

## Errors

Every error response is `{ "error": { "code", "message", "details"? } }`, built by the global filter in `src/common/filters/http-exception.filter.ts`.

- A broken business rule is a domain error: a class extending `DomainError` (`src/common/errors/domain-error.ts`) with a `code`, kept next to its feature (e.g. `src/user/user.errors.ts`). Services and repositories throw it; they don't throw Nest's `HttpException`s and don't know HTTP statuses.
- The HTTP status of each code lives in one table, `src/common/filters/domain-error-status.ts`. Add a row for every new domain error: an unmapped code answers 500 `INTERNAL_SERVER_ERROR` and logs an error.
- Repositories must not let a `Prisma.PrismaClientValidationError` escape: its message prints the whole query (password hashes included) and the filter logs it. Rethrow an error with no data, as `UserRepository` does.
- Request validation errors come from the Zod schema (`@Body({ schema })`) and answer 400 `VALIDATION_ERROR` with `details`. Malformed JSON answers 400 `INVALID_JSON`; other HttpExceptions take their status name as the code (e.g. 413 `PAYLOAD_TOO_LARGE`).

## Authentication

Sign-in issues a JWT access token (`@nestjs/jwt`, HS256, `sub` = user id) that clients send as `Authorization: Bearer <token>`. The API keeps no session: there is no logout endpoint and a token is valid until it expires (`JWT_EXPIRES_IN_SECONDS`).

- `AccessTokenGuard` (`src/auth/access-token.guard.ts`, registered as `APP_GUARD` in `AppModule`) makes **every route require a valid token**. Mark open routes `@Public()` (`src/auth/public.decorator.ts`); read the user with `@CurrentUser()` (`src/auth/current-user.decorator.ts`, a `PublicUser`). It loads the user on every request, so a deleted user is shut out at once. Every failure answers 401 `UNAUTHENTICATED` with `WWW-Authenticate: Bearer`.
- `TokenService` (`src/token/`) signs and verifies tokens and accepts only HS256. `JWT_SECRET` must be at least 32 characters.
- Passwords are argon2 (`HashService`). `AuthService` checks them (`verifyCredentials()`: a dummy hash for unknown emails, rehash on login); `UserService` hashes on create and stores what it is given.
- Rate limits use `@nestjs/throttler` with two named throttlers (`src/auth/throttle.ts`): `default` per IP and `account` per email in the body. Routes opt in with `@UseGuards(ThrottlerGuard)`; skip `account` where the body has no email to key on.

