import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CreateClienteDto, UpdateClienteDto } from './dto/cliente.dto';
import { ClienteEntity } from './entity/cliente.entity';

@Injectable()
export class ClientesService {
  constructor(@Inject('DATABASE') private readonly db: DataSource) {}

  async listar(usuarioId: number, q?: string) {
    const query = this.db
      .getRepository(ClienteEntity)
      .createQueryBuilder('c')
      .where('c.usuarioId = :usuarioId', { usuarioId })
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

  async crear(usuarioId: number, dto: CreateClienteDto) {
    const repo = this.db.getRepository(ClienteEntity);
    const cliente = repo.create({
      usuarioId,
      nombre: dto.nombre.trim(),
      codigoCliente: dto.codigoCliente?.trim() || null,
      compania: dto.compania?.trim() || null,
      direccion: dto.direccion?.trim() || null,
      ciudad: dto.ciudad?.trim() || null,
      correo: dto.correo?.trim() || null,
      telefonoWhatsapp: dto.telefonoWhatsapp?.trim() || null,
      createdBy: usuarioId,
      modifiedBy: usuarioId,
      isActive: 1,
    });
    const saved = await repo.save(cliente);
    return this.serialize(saved);
  }

  async actualizar(usuarioId: number, id: number, dto: UpdateClienteDto) {
    const repo = this.db.getRepository(ClienteEntity);
    const cliente = await repo.findOne({
      where: { id, usuarioId, isActive: 1 },
    });
    if (!cliente) {
      throw new NotFoundException('Cliente no encontrado.');
    }

    if (dto.nombre !== undefined) cliente.nombre = dto.nombre.trim();
    if (dto.codigoCliente !== undefined)
      cliente.codigoCliente = dto.codigoCliente.trim() || null;
    if (dto.compania !== undefined) cliente.compania = dto.compania.trim() || null;
    if (dto.direccion !== undefined) cliente.direccion = dto.direccion.trim() || null;
    if (dto.ciudad !== undefined) cliente.ciudad = dto.ciudad.trim() || null;
    if (dto.correo !== undefined) cliente.correo = dto.correo.trim() || null;
    if (dto.telefonoWhatsapp !== undefined)
      cliente.telefonoWhatsapp = dto.telefonoWhatsapp.trim() || null;
    cliente.modifiedBy = usuarioId;

    const saved = await repo.save(cliente);
    return this.serialize(saved);
  }

  async eliminar(usuarioId: number, id: number) {
    const repo = this.db.getRepository(ClienteEntity);
    const cliente = await repo.findOne({
      where: { id, usuarioId, isActive: 1 },
    });
    if (!cliente) {
      throw new NotFoundException('Cliente no encontrado.');
    }
    cliente.isActive = 0;
    cliente.modifiedBy = usuarioId;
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
