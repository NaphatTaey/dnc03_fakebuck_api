import { Injectable, type OnModuleInit } from '@nestjs/common';
import { HashService } from '../hash/hash.service.js';
import { TokenService } from '../token/token.service.js';
import { UserService } from '../user/user.service.js';
import type { PublicUser } from '../user/user.types.js';
import { InvalidCredentialsError } from './auth.errors.js';
import type { LoginResult } from './auth.types.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';

@Injectable()
export class AuthService implements OnModuleInit {
  /** Verified against when the email is unknown, see verifyCredentials(). */
  private dummyHash = '';

  constructor(
    private readonly userService: UserService,
    private readonly hashService: HashService,
    private readonly tokenService: TokenService,
  ) {}

  // Built once at startup, so the first unknown-email login isn't slower
  // (an extra hash) than the ones after it.
  async onModuleInit(): Promise<void> {
    this.dummyHash = await this.hashService.hash('dummy-password');
  }

  register(input: RegisterDto): Promise<PublicUser> {
    return this.userService.create({
      email: input.email,
      password: input.password,
      displayName: input.displayName,
    });
  }

  /**
   * Verifies the credentials and issues an access token. The API keeps no
   * session: a token stays valid until it expires (JWT_EXPIRES_IN_SECONDS).
   * @throws InvalidCredentialsError
   */
  async login(input: LoginDto): Promise<LoginResult> {
    const user = await this.verifyCredentials(input.email, input.password);
    if (user === null) {
      throw new InvalidCredentialsError();
    }
    const accessToken = await this.tokenService.signAccessToken(user.id);
    return { accessToken };
  }

  /**
   * The user whose email and password match, or null. An unknown email and
   * a wrong password take about the same time (both run an argon2 verify),
   * so the response time doesn't tell which emails have an account.
   * The password hash stays inside this method: only the user leaves it.
   */
  private async verifyCredentials(
    email: string,
    password: string,
  ): Promise<PublicUser | null> {
    const credentials = await this.userService.findCredentialsByEmail(email);

    if (credentials === null) {
      await this.hashService.verify(this.dummyHash, password);
      return null;
    }

    const { user, passwordHash } = credentials;
    if (!(await this.hashService.verify(passwordHash, password))) {
      return null;
    }

    // The argon2 parameters changed since this hash was made: store a new
    // one while the plain password is at hand (the only time it is).
    if (this.hashService.needsRehash(passwordHash)) {
      await this.userService.updatePasswordHash(
        user.id,
        await this.hashService.hash(password),
      );
    }
    return user;
  }
}
