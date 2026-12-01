import {
  ConflictException,
  Injectable,
  NotImplementedException,
} from '@nestjs/common';
import { Prisma } from '../persistence/generated/prisma/client.js';
import { PrismaService } from '../persistence/prisma.service.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { UserResponse } from './dto/user-response.dto.js';

const userResponseSelect = {
  id: true,
  email: true,
  displayName: true,
  bio: true,
  profileImageUrl: true,
  coverImageUrl: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async register(input: RegisterDto): Promise<UserResponse> {
    const passwordHash = await this.hashPassword(input.password);

    try {
      return await this.prisma.user.create({
        data: {
          email: input.email,
          passwordHash,
          displayName: input.displayName,
        },
        select: userResponseSelect,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException({
          code: 'EMAIL_ALREADY_REGISTERED',
          message: 'Email is already registered',
        });
      }
      throw error;
    }
  }

  // TODO: choose a password hashing algorithm. Until then registration
  // answers 501 so no plain-text password is ever stored.
  private hashPassword(_password: string): Promise<string> {
    throw new NotImplementedException('Password hashing is not set up yet');
  }
}
