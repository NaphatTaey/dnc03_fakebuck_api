import type { ThrottlerOptions } from '@nestjs/throttler';

/**
 * Named throttlers (ThrottlerModule.forRoot). Routes guarded by
 * ThrottlerGuard run every one of them unless they skip it.
 * - default: per IP.
 * - account: per email in the body, so guessing one account's password
 *   from many IPs is limited too. Runs before validation, so it reads the
 *   raw body defensively.
 */
export const throttlers: ThrottlerOptions[] = [
  { name: 'default', ttl: 60_000, limit: 100 },
  {
    name: 'account',
    ttl: 15 * 60_000,
    limit: 5,
    getTracker: (req: Record<string, any>): string => {
      const email: unknown = req.body?.email;
      return typeof email === 'string'
        ? `email:${email.trim().toLowerCase()}`
        : `ip:${String(req.ip)}`;
    },
  },
];
