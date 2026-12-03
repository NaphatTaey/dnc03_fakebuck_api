import { Injectable } from '@nestjs/common';
import argon2 from 'argon2';

/**
 * Password hashing with argon2id (the library's defaults:
 * 64 MiB memory, 3 iterations, parallelism 4). The salt and the
 * parameters are stored inside the hash string, so verify() needs
 * nothing else. Both calls run on libuv's thread pool, not the event loop.
 */
@Injectable()
export class HashService {
  hash(plain: string): Promise<string> {
    return argon2.hash(plain, { type: argon2.argon2id });
  }

  verify(hash: string, plain: string): Promise<boolean> {
    return argon2.verify(hash, plain);
  }

  /** True when the hash was made with other parameters than hash() uses now. */
  needsRehash(hash: string): boolean {
    return argon2.needsRehash(hash);
  }
}
