export interface JwtPayload {
  userId: string; // cuid
  email: string;
  // "USER" | "ADMIN"
  role: string;
  username?: string;
  iat?: number;
  exp?: number;
}

// req.user after AuthGuard
export type AuthenticatedUser = JwtPayload;
