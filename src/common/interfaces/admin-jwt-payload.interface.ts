import { AdminRole } from '@prisma/client';

// Shaped differently from the user JwtPayload and signed with a separate secret,
// so a user token can never be replayed as an admin token
export interface AdminJwtPayload {
  adminUserId: string;
  email: string;
  role: AdminRole;
  iat?: number;
  exp?: number;
}

export type AuthenticatedAdmin = AdminJwtPayload;
