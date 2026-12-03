import { z } from 'zod';
import { requiredString } from './fields.js';

/**
 * The email field of register and login. Trimmed and lowercased before the
 * format check, so " A@b.com " is accepted and stored/looked up as "a@b.com".
 */
export const emailSchema = requiredString('Email')
  .trim()
  .toLowerCase()
  .max(254, { error: 'Email must be at most 254 characters' })
  .pipe(z.email({ error: 'Email must be a valid email address' }));
