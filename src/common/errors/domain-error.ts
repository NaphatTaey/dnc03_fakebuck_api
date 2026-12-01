/**
 * A broken business rule ("email already registered", "post not found").
 * Knows nothing about HTTP or the database: services and repositories throw
 * it, and the HTTP layer maps `code` to a status (see domain-error-status.ts).
 */
export abstract class DomainError extends Error {
  abstract readonly code: string;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}
