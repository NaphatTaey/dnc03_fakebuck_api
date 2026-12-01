import { Injectable } from '@nestjs/common';
import { HashService } from '../hash/hash.service.js';
import { UserRepository } from './user.repository.js';
import type { PublicUser } from './user.types.js';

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

  /** @throws EmailAlreadyRegisteredError */
  async create(input: CreateUserInput): Promise<PublicUser> {
    const passwordHash = await this.hashService.hash(input.password);

    return this.userRepository.create({
      email: input.email,
      passwordHash,
      displayName: input.displayName,
    });
  }
}
