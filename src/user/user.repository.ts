import { Injectable } from '@nestjs/common';
import { Prisma } from '../persistence/generated/prisma/client.js';
import { PrismaService } from '../persistence/prisma.service.js';
import { EmailAlreadyRegisteredError } from './user.errors.js';
import type { PublicUser } from './user.types.js';

/**
 * Picks the PublicUser fields. create() returns Prisma's row as PublicUser,
 * so the build fails if this select and that type drift apart.
 */
const publicUserSelect = {
  id: true,
  email: true,
  displayName: true,
  bio: true,
  profileImageUrl: true,
  coverImageUrl: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

export type NewUser = {
  email: string;
  passwordHash: string;
  displayName?: string;
};

/** The only place that queries the users table. */
@Injectable()
export class UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** @throws EmailAlreadyRegisteredError */
  async create(user: NewUser): Promise<PublicUser> {
    try {
      return await this.prisma.user.create({
        data: user,
        select: publicUserSelect,
      });
    } catch (error) {
      // The only unique column of users is email.
      if (this.isUniqueConstraintError(error)) {
        throw new EmailAlreadyRegisteredError();
      }
      throw error;
    }
  }

  /** True when a Prisma call failed on a unique constraint (P2002). */
  private isUniqueConstraintError(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }
}
