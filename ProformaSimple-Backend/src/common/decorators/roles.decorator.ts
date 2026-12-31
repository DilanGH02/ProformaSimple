import { SetMetadata } from '@nestjs/common';
import { RolNegocio } from '../auth-request';

export const ROLES_KEY = 'salcot_roles';
export const Roles = (...roles: RolNegocio[]) => SetMetadata(ROLES_KEY, roles);
