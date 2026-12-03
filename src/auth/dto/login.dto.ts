import { z } from 'zod';
import { emailSchema } from './email.schema.js';
import {
  bodyObjectOptions,
  NO_CONTROL_CHARS,
  requiredString,
} from './fields.js';

export const loginSchema = z.strictObject(
  {
    email: emailSchema,
    // No complexity rules here: those belong to sign-up, and changing them
    // must not lock out existing accounts. The max bounds the argon2 cost.
    password: requiredString('Password')
      .min(1, { error: 'Password must not be empty' })
      .max(128, { error: 'Password must be at most 128 characters' })
      .regex(NO_CONTROL_CHARS, {
        error: 'Password must not contain control characters',
      }),
  },
  bodyObjectOptions,
);

export type LoginDto = z.infer<typeof loginSchema>;
