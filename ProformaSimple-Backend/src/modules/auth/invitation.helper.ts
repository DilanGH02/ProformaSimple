import { createHash } from 'node:crypto';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { NegocioInvitacionEntity } from '../negocios/entity/negocio-invitacion.entity';
import { NegocioMiembroEntity } from '../negocios/entity/negocio-miembro.entity';
import { NegocioEntity } from '../negocios/entity/negocio.entity';
import { UsuarioEntity } from './entity/usuario.entity';
import { normalizeRolNegocio } from './guards/tenant.guard';

export function hashInvitationToken(token: string): string {
  return createHash('sha256').update(token.trim()).digest('hex');
}

export function normalizeInviteCode(raw: string): string {
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (cleaned.length === 6) {
    return `${cleaned.slice(0, 3)}-${cleaned.slice(3)}`;
  }
  return raw.trim().toUpperCase();
}

export async function findValidInvitation(
  manager: EntityManager,
  codigoOrToken: string,
): Promise<{ invitacion: NegocioInvitacionEntity; negocio: NegocioEntity }> {
  const clean = (codigoOrToken || '').trim();
  if (!clean) {
    throw new BadRequestException('Ingresa un código o enlace de invitación válido.');
  }

  const invRepo = manager.getRepository(NegocioInvitacionEntity);
  let invitacion: NegocioInvitacionEntity | null = null;

  // Si parece código corto (6-8 chars con o sin guion), buscamos por CODIGO
  if (clean.length <= 12) {
    const normalizedCode = normalizeInviteCode(clean);
    invitacion = await invRepo.findOne({
      where: { codigo: normalizedCode, isActive: 1 },
      order: { id: 'DESC' },
    });
  }

  // Si no se halló por código corto, probamos por hash SHA-256 del token largo del enlace
  if (!invitacion) {
    const tokenHash = hashInvitationToken(clean);
    invitacion = await invRepo.findOne({
      where: { tokenHash, isActive: 1 },
      order: { id: 'DESC' },
    });
  }

  if (!invitacion) {
    throw new NotFoundException(
      'No encontramos ninguna invitación con ese código. Verifica que esté bien escrito.',
    );
  }

  if (invitacion.estado === 'ACEPTADA') {
    throw new BadRequestException('Esta invitación ya fue utilizada anteriormente.');
  }
  if (invitacion.estado === 'REVOCADA') {
    throw new BadRequestException('Esta invitación fue cancelada por el administrador del negocio.');
  }
  if (
    invitacion.estado !== 'PENDIENTE' ||
    (invitacion.fechaExpira && invitacion.fechaExpira.getTime() < Date.now())
  ) {
    if (invitacion.estado === 'PENDIENTE') {
      await invRepo.update(Number(invitacion.id), { estado: 'VENCIDA' });
    }
    throw new BadRequestException(
      'Esta invitación ya venció. Pídele al administrador del negocio que te envíe una nueva.',
    );
  }

  const negocio = await manager.findOne(NegocioEntity, {
    where: { id: Number(invitacion.negocioId), isActive: 1 },
  });
  if (!negocio) {
    throw new NotFoundException('El negocio de esta invitación ya no está disponible.');
  }

  return { invitacion, negocio };
}

export async function redeemInvitationInTransaction(
  manager: EntityManager,
  params: {
    userId: number;
    userEmail: string;
    userNombre?: string | null;
    codigoOrToken: string;
  },
): Promise<{ negocioId: number; rol: string; negocioNombre: string }> {
  const { invitacion, negocio } = await findValidInvitation(
    manager,
    params.codigoOrToken,
  );

  if (
    invitacion.correo &&
    invitacion.correo.trim().toLowerCase() !== params.userEmail.trim().toLowerCase()
  ) {
    throw new BadRequestException(
      `Esta invitación fue emitida exclusivamente para el correo ${invitacion.correo}.`,
    );
  }

  const negocioId = Number(negocio.id);
  const rol = normalizeRolNegocio(invitacion.rol);
  const miembroRepo = manager.getRepository(NegocioMiembroEntity);

  const existingMember = await miembroRepo.findOne({
    where: { negocioId, usuarioId: params.userId },
    order: { id: 'DESC' },
  });

  const displayName =
    params.userNombre?.trim() || params.userEmail.split('@')[0];

  if (existingMember) {
    if (existingMember.isActive === 1 && existingMember.estado === 'ACTIVO') {
      // Ya pertenece activamente: simplemente seleccionamos este negocio y marcamos invitación si seguía abierta
      await manager.update(UsuarioEntity, params.userId, {
        onboardingCompleto: 1,
        ultimoNegocioId: negocioId,
        modifiedBy: params.userId,
      });
      return {
        negocioId,
        rol: existingMember.rol || rol,
        negocioNombre: negocio.nombre || 'Negocio',
      };
    }

    existingMember.rol = rol;
    existingMember.estado = 'ACTIVO';
    existingMember.isActive = 1;
    existingMember.nombreMostrado = existingMember.nombreMostrado || displayName;
    existingMember.invitadoPor = invitacion.invitadoPor;
    existingMember.fechaUnion = new Date();
    existingMember.modifiedBy = params.userId;
    await miembroRepo.save(existingMember);
  } else {
    await miembroRepo.save(
      miembroRepo.create({
        negocioId,
        usuarioId: params.userId,
        rol,
        nombreMostrado: displayName,
        estado: 'ACTIVO',
        invitadoPor: invitacion.invitadoPor,
        fechaUnion: new Date(),
        createdBy: params.userId,
        modifiedBy: params.userId,
        isActive: 1,
      }),
    );
  }

  await manager.update(NegocioInvitacionEntity, Number(invitacion.id), {
    estado: 'ACEPTADA',
    aceptadoPor: params.userId,
    fechaAceptacion: new Date(),
    modifiedBy: params.userId,
  });

  await manager.update(UsuarioEntity, params.userId, {
    onboardingCompleto: 1,
    ultimoNegocioId: negocioId,
    modifiedBy: params.userId,
  });

  return {
    negocioId,
    rol,
    negocioNombre: negocio.nombre || 'Negocio',
  };
}
