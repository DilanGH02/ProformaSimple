import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CreateClienteDto, UpdateClienteDto } from './dto/cliente.dto';
import { ClienteEntity } from './entity/cliente.entity';

@Injectable()
export class ClientesService {
  constructor(@Inject('DATABASE') private readonly db: DataSource) {}

  async listar(negocioId: number, q?: string) {
    const query = this.db
      .getRepository(ClienteEntity)
      .createQueryBuilder('c')
      .where('c.negocioId = :negocioId', { negocioId })
      .andWhere('c.isActive = 1');

    if (q?.trim()) {
      const term = `%${q.trim()}%`;
      query.andWhere(
        '(c.nombre LIKE :term OR c.compania LIKE :term OR c.codigoCliente LIKE :term OR c.telefonoWhatsapp LIKE :term)',
        {
          term,
        },
      );
    }

    const rows = await query.orderBy('c.nombre', 'ASC').getMany();
    return rows.map((row) => this.serialize(row));
  }

  async crear(negocioId: number, actorUserId: number, dto: CreateClienteDto) {
    const repo = this.db.getRepository(ClienteEntity);
    const cliente = repo.create({
      negocioId,
      usuarioId: actorUserId,
      nombre: dto.nombre.trim(),
      codigoCliente: dto.codigoCliente?.trim() || null,
      compania: dto.compania?.trim() || null,
      direccion: dto.direccion?.trim() || null,
      ciudad: dto.ciudad?.trim() || null,
      correo: dto.correo?.trim() || null,
      telefonoWhatsapp: dto.telefonoWhatsapp?.trim() || null,
      createdBy: actorUserId,
      modifiedBy: actorUserId,
      isActive: 1,
    });
    const saved = await repo.save(cliente);
    return this.serialize(saved);
  }

  async actualizar(
    negocioId: number,
    actorUserId: number,
    id: number,
    dto: UpdateClienteDto,
  ) {
    const repo = this.db.getRepository(ClienteEntity);
    const cliente = await repo.findOne({
      where: { id, negocioId, isActive: 1 },
    });
    if (!cliente) {
      throw new NotFoundException('Cliente no encontrado.');
    }

    if (dto.nombre !== undefined) cliente.nombre = dto.nombre.trim();
    if (dto.codigoCliente !== undefined)
      cliente.codigoCliente = dto.codigoCliente.trim() || null;
    if (dto.compania !== undefined)
      cliente.compania = dto.compania.trim() || null;
    if (dto.direccion !== undefined)
      cliente.direccion = dto.direccion.trim() || null;
    if (dto.ciudad !== undefined) cliente.ciudad = dto.ciudad.trim() || null;
    if (dto.correo !== undefined) cliente.correo = dto.correo.trim() || null;
    if (dto.telefonoWhatsapp !== undefined)
      cliente.telefonoWhatsapp = dto.telefonoWhatsapp.trim() || null;
    cliente.modifiedBy = actorUserId;

    const saved = await repo.save(cliente);
    return this.serialize(saved);
  }

  async eliminar(negocioId: number, actorUserId: number, id: number) {
    const repo = this.db.getRepository(ClienteEntity);
    const cliente = await repo.findOne({
      where: { id, negocioId, isActive: 1 },
    });
    if (!cliente) {
      throw new NotFoundException('Cliente no encontrado.');
    }
    cliente.isActive = 0;
    cliente.modifiedBy = actorUserId;
    await repo.save(cliente);
    return { ok: true };
  }

  private serialize(cliente: ClienteEntity) {
    return {
      id: Number(cliente.id),
      nombre: cliente.nombre ?? '',
      codigoCliente: cliente.codigoCliente ?? '',
      compania: cliente.compania ?? '',
      direccion: cliente.direccion ?? '',
      ciudad: cliente.ciudad ?? '',
      correo: cliente.correo ?? '',
      telefonoWhatsapp: cliente.telefonoWhatsapp ?? '',
      dateCreated: cliente.dateCreated,
    };
  }
}
