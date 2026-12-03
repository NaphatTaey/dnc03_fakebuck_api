import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { PublicUser } from '../user/user.types.js';
import type { AuthenticatedRequest } from './access-token.guard.js';

/** The signed-in user that AccessTokenGuard loaded. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): PublicUser => {
    const { user } = context
      .switchToHttp()
      .getRequest<Partial<AuthenticatedRequest>>();

    // A bug, not a client error: the route is @Public() but reads the user.
    // A plain Error becomes a logged 500 rather than a 401.
    if (!user) {
      throw new Error(
        '@CurrentUser() used on a route without a signed-in user',
      );
    }
    return user;
  },
);
