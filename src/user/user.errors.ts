import { DomainError } from '../common/errors/domain-error.js';

export class EmailAlreadyExistsError extends DomainError {
  readonly code = 'EMAIL_ALREADY_EXISTS';

  constructor() {
    super('Email is already registered');
  }
}
