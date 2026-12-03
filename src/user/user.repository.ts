import { Injectable } from '@nestjs/common';
import { Prisma } from '../persistence/generated/prisma/client.js';
import { PrismaService } from '../persistence/prisma.service.js';
import { EmailAlreadyExistsError } from './user.errors.js';
import type { PublicUser, UserCredentials } from './user.types.js';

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

  /** @throws EmailAlreadyExistsError */
  async create(user: NewUser): Promise<PublicUser> {
    try {
      return await this.prisma.user.create({
        data: user,
        select: publicUserSelect,
      });
    } catch (error) {
      // The only unique column of users is email.
      if (this.isUniqueConstraintError(error)) {
        throw new EmailAlreadyExistsError();
      }
      throw this.withoutQueryArguments(error, 'users.create');
    }
  }

  async existsByEmail(email: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    return user !== null;
  }

  async findCredentialsByEmail(email: string): Promise<UserCredentials | null> {
    const row = await this.prisma.user.findUnique({
      where: { email },
      select: { ...publicUserSelect, passwordHash: true },
    });
    if (row === null) {
      return null;
    }
    const { passwordHash, ...user } = row;
    return { user, passwordHash };
  }

  async findById(id: string): Promise<PublicUser | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: publicUserSelect,
    });
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: { passwordHash },
      select: { id: true },
    });
  }

  /** True when a Prisma call failed on a unique constraint (P2002). */
  private isUniqueConstraintError(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }

  /**
   * A PrismaClientValidationError prints the whole query in its message,
   * password hash included, and the exception filter logs that message.
   * Replace it with an error that names the query but carries no data.
   */
  private withoutQueryArguments(error: unknown, query: string): unknown {
    if (error instanceof Prisma.PrismaClientValidationError) {
      return new Error(`Invalid arguments for ${query}`);
    }
    return error;
  }
}
