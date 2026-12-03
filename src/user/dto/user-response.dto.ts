import type { PublicUser } from '../user.types.js';

/**
 * A user as the API sends it. Controllers map with toUserResponse() rather
 * than returning what a service gave them, so only the fields listed here
 * ever reach a client, whatever the service or the database adds later.
 */
export type UserResponseDto = {
  id: string;
  email: string;
  displayName: string | null;
  bio: string | null;
  profileImageUrl: string | null;
  coverImageUrl: string | null;
  /** ISO 8601, UTC. */
  createdAt: string;
  /** ISO 8601, UTC. */
  updatedAt: string;
};

export function toUserResponse(user: PublicUser): UserResponseDto {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    bio: user.bio,
    profileImageUrl: user.profileImageUrl,
    coverImageUrl: user.coverImageUrl,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
