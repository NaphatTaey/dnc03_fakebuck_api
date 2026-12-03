import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from './env.schema.js';

@Injectable()
export class AppConfigService {
  constructor(private readonly configService: ConfigService<Env, true>) {}

  get app(): { readonly port: number } {
    return {
      port: this.configService.get('PORT', { infer: true }),
    };
  }

  get database(): { readonly url: string } {
    return {
      url: this.configService.get('DATABASE_URL', { infer: true }),
    };
  }

  get jwt(): { readonly secret: string; readonly expiresInSeconds: number } {
    return {
      secret: this.configService.get('JWT_SECRET', { infer: true }),
      expiresInSeconds: this.configService.get('JWT_EXPIRES_IN_SECONDS', {
        infer: true,
      }),
    };
  }
}
