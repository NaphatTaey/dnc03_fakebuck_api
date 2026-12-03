import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { SkipThrottle, Throttle, ThrottlerGuard } from '@nestjs/throttler';
import {
  toUserResponse,
  type UserResponseDto,
} from '../user/dto/user-response.dto.js';
import type { PublicUser } from '../user/user.types.js';
import { AuthService } from './auth.service.js';
import type { LoginResult } from './auth.types.js';
import { CurrentUser } from './current-user.decorator.js';
import { loginSchema, type LoginDto } from './dto/login.dto.js';
import { registerSchema, type RegisterDto } from './dto/register.dto.js';
import { Public } from './public.decorator.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // Every sign-up costs an argon2 hash: at most 5 per minute per IP.
  @Post('register')
  @Public()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @SkipThrottle({ account: true })
  async register(
    @Body({ schema: registerSchema }) body: RegisterDto,
  ): Promise<{ data: UserResponseDto }> {
    const user = await this.authService.register(body);
    return { data: toUserResponse(user) };
  }

  // Limits password guessing: 5 attempts per minute per IP, and 5 per
  // 15 minutes per account (the `account` throttler, keyed by email).
  @Post('login')
  @Public()
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async login(
    @Body({ schema: loginSchema }) body: LoginDto,
  ): Promise<{ data: LoginResult }> {
    const result = await this.authService.login(body);
    return { data: result };
  }

  @Get('me')
  // Personal data: neither the browser nor a proxy may keep a copy.
  @Header('Cache-Control', 'no-store')
  me(@CurrentUser() user: PublicUser): { data: UserResponseDto } {
    return { data: toUserResponse(user) };
  }
}
