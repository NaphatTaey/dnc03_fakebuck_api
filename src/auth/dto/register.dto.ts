import { z } from 'zod';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)\S+$/;

const requiredString = (field: string): z.ZodString =>
  z.string({
    error: (issue) =>
      issue.input === undefined
        ? `${field} is required`
        : `${field} must be a string`,
  });

export const registerSchema = z.strictObject(
  {
    // Trim before checking the format, so " a@b.com " is accepted.
    email: requiredString('Email')
      .trim()
      .toLowerCase()
      .max(254, { error: 'Email must be at most 254 characters' })
      .pipe(z.email({ error: 'Email must be a valid email address' })),
    password: requiredString('Password')
      .min(8, { error: 'Password must be at least 8 characters' })
      .max(128, { error: 'Password must be at most 128 characters' })
      .regex(PASSWORD_REGEX, {
        error:
          'Password must contain an uppercase letter, a lowercase letter and a number, with no spaces',
      }),
    displayName: requiredString('Display name')
      .trim()
      .min(1, { error: 'Display name must not be empty' })
      .max(100, { error: 'Display name must be at most 100 characters' })
      .optional(),
  },
  {
    // The body is undefined when nothing is sent, or when it isn't JSON
    // (the JSON parser only runs for Content-Type: application/json).
    error: (issue) =>
      issue.input === undefined
        ? 'Request body is required and must be sent as application/json'
        : 'Request body must be a JSON object',
  },
);

export type RegisterDto = z.infer<typeof registerSchema>;
