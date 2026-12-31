import type { Request } from 'express';

export type RolNegocio = 'DUENO' | 'ADMIN' | 'TECNICO' | 'LECTURA';

export interface AuthUser {
  id: number;
  correo: string;
  nombre?: string | null;
  ultimoNegocioId?: number | null;
}

export interface AuthTenant {
  negocioId: number;
  rol: RolNegocio;
  miembroId: number | null;
  nombreMostrado: string;
}

export interface AuthRequest extends Request {
  user: AuthUser;
  tenant: AuthTenant;
}
