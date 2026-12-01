import { BadRequestException } from '@nestjs/common';
import type { ErrorBody, ErrorDetail } from '../error-response.js';

/** A Standard Schema issue, plus the extra fields Zod puts on its issues. */
type Issue = {
  readonly message: string;
  readonly path?: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }>;
  readonly code?: string;
  readonly keys?: readonly string[];
};

function toFieldPath(path: Issue['path']): string[] {
  return (path ?? []).map((segment) =>
    String(typeof segment === 'object' ? segment.key : segment),
  );
}

function toDetails(issue: Issue): ErrorDetail[] {
  const path = toFieldPath(issue.path);
  const rule = issue.code ?? 'invalid';

  // Zod reports every unknown key in one issue on the parent object:
  // split it so each unknown key gets its own entry with its own field.
  if (rule === 'unrecognized_keys' && issue.keys?.length) {
    return issue.keys.map((key) => ({
      field: [...path, key].join('.'),
      rule,
      message: `Unrecognized key: "${key}"`,
    }));
  }

  return [{ field: path.join('.'), rule, message: issue.message }];
}

export function validationExceptionFactory(
  issues: readonly Issue[],
): BadRequestException {
  const body: ErrorBody = {
    code: 'VALIDATION_FAILED',
    message: 'Request validation failed',
    details: issues.flatMap((issue) => toDetails(issue)),
  };
  return new BadRequestException(body);
}
