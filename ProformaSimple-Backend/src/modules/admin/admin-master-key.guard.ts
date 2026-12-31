import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';

const MIN_MASTER_KEY_LENGTH = 24;

function sha256(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

export function isValidAdminMasterKey(provided: string): boolean {
  const expected = (process.env.ADMIN_MASTER_KEY || '').trim();
  if (expected.length < MIN_MASTER_KEY_LENGTH) return false;
  const candidate = String(provided || '').trim();
  if (!candidate) return false;
  return timingSafeEqual(sha256(candidate), sha256(expected));
}

@Injectable()
export class AdminMasterKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const expected = (process.env.ADMIN_MASTER_KEY || '').trim();
    if (expected.length < MIN_MASTER_KEY_LENGTH) {
      throw new ForbiddenException(
        'ADMIN_MASTER_KEY no está configurada o es menor a 24 caracteres.',
      );
    }

    const req = context.switchToHttp().getRequest<Request>();
    const rawHeader = req.headers['x-admin-key'];
    const provided = Array.isArray(rawHeader)
      ? String(rawHeader[0] || '').trim()
      : String(rawHeader || '').trim();

    if (!provided) {
      throw new UnauthorizedException('Falta el header x-admin-key.');
    }

    if (!isValidAdminMasterKey(provided)) {
      throw new UnauthorizedException('Master key inválida.');
    }

    return true;
  }
}
