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

const INTERNAL_ERROR: ErrorBody = {
  code: 'INTERNAL_ERROR',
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

function toErrorBody(exception: HttpException): ErrorBody {
  const response = exception.getResponse();

  // Thrown with our shape, e.g. new ConflictException({ code, message }).
  if (isErrorBody(response)) {
    const { code, message, details } = response;
    return details ? { code, message, details } : { code, message };
  }

  // Thrown the Nest way, e.g. new NotFoundException('User not found'):
  // the code comes from the status name (NOT_FOUND, BAD_REQUEST, ...).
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
 * Unexpected errors (and 5xx other than 501) answer a generic
 * INTERNAL_ERROR and are logged, so no internals reach the client.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();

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
