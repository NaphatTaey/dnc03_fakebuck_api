import { HttpStatus } from '@nestjs/common';

/**
 * HTTP status for each DomainError code. Add a row here for every new
 * domain error: a code missing from this table answers 500 and is logged.
 */
export const domainErrorStatus: Readonly<Record<string, HttpStatus>> = {
  EMAIL_ALREADY_EXISTS: HttpStatus.CONFLICT,
  INVALID_CREDENTIALS: HttpStatus.UNAUTHORIZED,
  UNAUTHENTICATED: HttpStatus.UNAUTHORIZED,
};
