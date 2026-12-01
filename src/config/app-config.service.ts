import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from './env.schema.js';

@Injectable()
export class AppConfigService {
  constructor(private readonly configService: ConfigService<Env, true>) {}

  get database(): { readonly url: string } {
    return {
      url: this.configService.get('DATABASE_URL', { infer: true }),
    };
  }
}
