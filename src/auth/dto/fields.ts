import { z } from 'zod';

// No control characters (U+0000–U+001F, U+007F–U+009F): PostgreSQL rejects
// U+0000 in text columns (a 500), and the others don't belong in these fields.
export const NO_CONTROL_CHARS = /^\P{Cc}*$/u;

/** A string field with "<Field> is required" / "<Field> must be a string". */
export const requiredString = (field: string): z.ZodString =>
  z.string({
    error: (issue) =>
      issue.input === undefined
        ? `${field} is required`
        : `${field} must be a string`,
  });

/**
 * Options for the body's z.strictObject(). The body is undefined when
 * nothing is sent, or when it isn't JSON (the JSON parser only runs for
 * Content-Type: application/json).
 */
export const bodyObjectOptions = {
  error: (issue: { input: unknown }): string =>
    issue.input === undefined
      ? 'Request body is required and must be sent as application/json'
      : 'Request body must be a JSON object',
};
