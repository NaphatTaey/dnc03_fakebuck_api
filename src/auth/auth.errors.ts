import { DomainError } from '../common/errors/domain-error.js';

/** Unknown email or wrong password: deliberately the same error for both. */
export class InvalidCredentialsError extends DomainError {
  readonly code = 'INVALID_CREDENTIALS';

  constructor() {
    super('Invalid email or password');
  }
}

/**
 * One code for every way authentication fails (no token, bad or expired
 * token, user gone): the client does the same in each case, sign in again.
 * The message differs only to help debugging.
 */
export class UnauthenticatedError extends DomainError {
  readonly code = 'UNAUTHENTICATED';
}
