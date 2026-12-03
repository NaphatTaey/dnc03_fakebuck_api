import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { AccessTokenGuard } from './auth/access-token.guard.js';
import { AuthModule } from './auth/auth.module.js';
import { throttlers } from './auth/throttle.js';
import { AppConfigModule } from './config/app-config.module.js';
import { HashModule } from './hash/hash.module.js';
import { PersistenceModule } from './persistence/persistence.module.js';
import { TokenModule } from './token/token.module.js';
import { UserModule } from './user/user.module.js';

@Module({
  imports: [
    AppConfigModule,
    // Applies only where ThrottlerGuard is used; routes set their own
    // limits with @Throttle(). Counters live in memory (one instance).
    ThrottlerModule.forRoot({
      throttlers,
      errorMessage: 'Too many requests, please try again later',
    }),
    PersistenceModule,
    AuthModule,
    UserModule,
    HashModule,
    TokenModule,
  ],
  providers: [
    // Every route requires a valid access token unless marked @Public().
    // Needs TokenModule and UserModule, imported above.
    { provide: APP_GUARD, useClass: AccessTokenGuard },
  ],
})
export class AppModule {}
