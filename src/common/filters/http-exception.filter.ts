import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import type { ErrorBody, ErrorResponse } from '../error-response.js';
import { DomainError } from '../errors/domain-error.js';
import { domainErrorStatus } from './domain-error-status.js';

const INTERNAL_ERROR: ErrorBody = {
  code: 'INTERNAL_SERVER_ERROR',
  message: 'Internal server error',
};

function isErrorBody(value: unknown): value is ErrorBody {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as ErrorBody).code === 'string' &&
    typeof (value as ErrorBody).message === 'string'
  );
}

/** Nest keeps the body parser's own error as the exception's cause. */
function isInvalidJson(exception: HttpException): boolean {
  const cause = exception.cause as { type?: unknown } | undefined;
  return cause?.type === 'entity.parse.failed';
}

function toErrorBody(exception: HttpException): ErrorBody {
  if (isInvalidJson(exception)) {
    return { code: 'INVALID_JSON', message: 'Request body is not valid JSON' };
  }

  const response = exception.getResponse();

  // Thrown with our shape, e.g. new ConflictException({ code, message }).
  if (isErrorBody(response)) {
    const { code, message, details } = response;
    return details ? { code, message, details } : { code, message };
  }

  // Thrown the Nest way, e.g. new NotFoundException('User not found'):
  // the code comes from the status name (NOT_FOUND, PAYLOAD_TOO_LARGE, ...).
  const raw =
    typeof response === 'object' && response !== null && 'message' in response
      ? (response as { message: unknown }).message
      : response;
  const message = Array.isArray(raw)
    ? raw.join('; ')
    : typeof raw === 'string'
      ? raw
      : exception.message;
  const code =
    (HttpStatus[exception.getStatus()] as string | undefined) ?? 'ERROR';

  return { code, message };
}

/**
 * Turns every error into `{ error: { code, message, details? } }`.
 * - DomainError: status from the domainErrorStatus table.
 * - HttpException: its own status.
 * Unexpected errors (and 5xx other than 501) answer a generic
 * INTERNAL_SERVER_ERROR and are logged, so no internals reach the client.
 * UNAUTHENTICATED also sends `WWW-Authenticate: Bearer` (RFC 6750).
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof DomainError) {
      const status = domainErrorStatus[exception.code];
      if (status !== undefined) {
        if (exception.code === 'UNAUTHENTICATED') {
          res.setHeader('WWW-Authenticate', 'Bearer');
        }
        const payload: ErrorResponse = {
          error: { code: exception.code, message: exception.message },
        };
        res.status(status).json(payload);
        return;
      }
      this.logger.error(
        `No HTTP status mapped for domain error code "${exception.code}": add it to domainErrorStatus`,
        exception.stack,
      );
      const payload: ErrorResponse = { error: INTERNAL_ERROR };
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(payload);
      return;
    }

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    let body: ErrorBody;
    if (
      exception instanceof HttpException &&
      (status < 500 || status === HttpStatus.NOT_IMPLEMENTED)
    ) {
      body = toErrorBody(exception);
    } else {
      body = INTERNAL_ERROR;
      this.logger.error(
        exception instanceof Error ? exception.message : String(exception),
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    const payload: ErrorResponse = { error: body };
    res.status(status).json(payload);
  }
}
