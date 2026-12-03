import { z } from 'zod';
import { emailSchema } from './email.schema.js';
import {
  bodyObjectOptions,
  NO_CONTROL_CHARS,
  requiredString,
} from './fields.js';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)\S+$/;

export const registerSchema = z.strictObject(
  {
    email: emailSchema,
    password: requiredString('Password')
      .min(8, { error: 'Password must be at least 8 characters' })
      .max(128, { error: 'Password must be at most 128 characters' })
      .regex(NO_CONTROL_CHARS, {
        error: 'Password must not contain control characters',
      })
      .regex(PASSWORD_REGEX, {
        error:
          'Password must contain an uppercase letter, a lowercase letter and a number, with no spaces',
      }),
    displayName: requiredString('Display name')
      .trim()
      .min(1, { error: 'Display name must not be empty' })
      .max(100, { error: 'Display name must be at most 100 characters' })
      .regex(NO_CONTROL_CHARS, {
        error: 'Display name must not contain control characters',
      })
      .optional(),
  },
  bodyObjectOptions,
);

export type RegisterDto = z.infer<typeof registerSchema>;
