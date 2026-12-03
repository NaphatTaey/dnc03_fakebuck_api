export type LoginResult = {
  /** A JWT: send it as `Authorization: Bearer <token>`. */
  accessToken: string;
};
