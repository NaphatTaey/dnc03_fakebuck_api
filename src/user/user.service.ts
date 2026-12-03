import { Injectable } from '@nestjs/common';
import { HashService } from '../hash/hash.service.js';
import { EmailAlreadyExistsError } from './user.errors.js';
import { UserRepository } from './user.repository.js';
import type { PublicUser, UserCredentials } from './user.types.js';

export type CreateUserInput = {
  email: string;
  /** Plain-text password: create() hashes it, only the hash is stored. */
  password: string;
  displayName?: string;
};

@Injectable()
export class UserService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly hashService: HashService,
  ) {}

  /** @throws EmailAlreadyExistsError */
  async create(input: CreateUserInput): Promise<PublicUser> {
    // Normalized here too, not only in the request schema: the unique index
    // on email is case-sensitive, and create() has callers besides HTTP.
    const email = normalizeEmail(input.email);

    // Checked before hashing, so a taken email doesn't cost an argon2 hash.
    // The repository still maps the unique violation for concurrent sign-ups.
    if (await this.userRepository.existsByEmail(email)) {
      throw new EmailAlreadyExistsError();
    }

    const passwordHash = await this.hashService.hash(input.password);

    return this.userRepository.create({
      email,
      passwordHash,
      displayName: input.displayName,
    });
  }

  /**
   * The user and their stored password hash, or null when no account has
   * this email. The email is normalized first, as create() stores it.
   */
  findCredentialsByEmail(email: string): Promise<UserCredentials | null> {
    return this.userRepository.findCredentialsByEmail(normalizeEmail(email));
  }

  /** Replaces the stored hash, e.g. with one made with newer parameters. */
  updatePasswordHash(userId: string, passwordHash: string): Promise<void> {
    return this.userRepository.updatePasswordHash(userId, passwordHash);
  }

  findById(id: string): Promise<PublicUser | null> {
    return this.userRepository.findById(id);
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
