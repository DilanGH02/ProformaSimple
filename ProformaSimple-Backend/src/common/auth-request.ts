import type { Request } from 'express';

export interface AuthUser {
  id: number;
  correo: string;
}

export interface AuthRequest extends Request {
  user: AuthUser;
}
