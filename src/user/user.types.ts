/**
 * The user fields that are safe to send to clients (no password hash).
 * Declared by hand so callers don't depend on Prisma's generated types.
 */
export type PublicUser = {
  id: string;
  email: string;
  displayName: string | null;
  bio: string | null;
  profileImageUrl: string | null;
  coverImageUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * A user with the stored password hash, for checking a password. Never put
 * it in a response or a log: map `user` with toUserResponse() instead.
 */
export type UserCredentials = {
  user: PublicUser;
  passwordHash: string;
};
