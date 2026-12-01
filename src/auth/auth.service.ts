import { Injectable } from '@nestjs/common';
import { UserService } from '../user/user.service.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { UserResponse } from './dto/user-response.dto.js';

@Injectable()
export class AuthService {
  constructor(private readonly userService: UserService) {}

  register(input: RegisterDto): Promise<UserResponse> {
    return this.userService.create({
      email: input.email,
      password: input.password,
      displayName: input.displayName,
    });
  }
}
