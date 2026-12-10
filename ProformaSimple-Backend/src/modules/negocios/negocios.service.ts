import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  DEFAULT_PDF_TEMPLATE,
  normalizePdfTemplate,
  parseJsonRecord,
  serializeJsonRecord,
} from '../../common/utils/template.util';
import { UsuarioEntity } from '../auth/entity/usuario.entity';
import { PlantillasService } from '../plantillas/plantillas.service';
import {
  StorageService,
  UploadedImageFile,
} from '../storage/storage.service';
import { UpdateNegocioDto } from './dto/negocio.dto';
import { NegocioEntity } from './entity/negocio.entity';

@Injectable()
export class NegociosService {
  constructor(
    @Inject('DATABASE') private readonly db: DataSource,
    private readonly plantillas: PlantillasService,
    private readonly storage: StorageService,
  ) {}

  private async ensureNegocioEntity(usuarioId: number): Promise<NegocioEntity> {
    const repo = this.db.getRepository(NegocioEntity);
    let negocio = await repo.findOne({
      where: { usuarioId, isActive: 1 },
    });

    if (!negocio) {
      const plantillaDefecto = await this.plantillas.obtenerDefecto();
      negocio = await repo.save(
        repo.create({
          usuarioId,
          plantillaId: plantillaDefecto ? Number(plantillaDefecto.id) : null,
          nombre: 'Mi Taller',
          pais: 'CR',
          moneda: 'CRC',
          simboloMoneda: '₡',
          terminoDocumento: 'PROFORMA',
          impuestoNombre: 'IVA',
          impuestoPorcentaje: 13,
          aplicaImpuestoDefecto: 0,
          validezDiasDefecto: 15,
          siguienteConsecutivo: 1,
          createdBy: usuarioId,
          modifiedBy: usuarioId,
          isActive: 1,
        }),
      );
    }

    return negocio;
  }

  async obtenerPorUsuario(usuarioId: number) {
    const negocio = await this.ensureNegocioEntity(usuarioId);
    return this.serializeWithPlantilla(negocio);
  }

  async subirLogo(usuarioId: number, file?: UploadedImageFile) {
    const negocio = await this.ensureNegocioEntity(usuarioId);
    const previousLogoUrl = negocio.logoUrl;
    const previousKey = this.storage.extractKey(previousLogoUrl);

    const { url, key } = await this.storage.uploadBusinessLogo(
      { id: Number(negocio.id), nombre: negocio.nombre },
      file,
      1,
    );
    negocio.logoUrl = url;
    negocio.modifiedBy = usuarioId;

    const saved = await this.db.getRepository(NegocioEntity).save(negocio);
    // Solo borra el archivo anterior si cambió de ruta/extensión (si es la misma key, R2 ya lo sobreescribió)
    if (previousLogoUrl && previousKey && previousKey !== key) {
      await this.storage.deleteByPublicUrl(previousLogoUrl);
    }

    return this.serializeWithPlantilla(saved);
  }

  async eliminarLogo(usuarioId: number) {
    const negocio = await this.ensureNegocioEntity(usuarioId);
    const previousLogoUrl = negocio.logoUrl;

    negocio.logoUrl = null;
    negocio.modifiedBy = usuarioId;
    const saved = await this.db.getRepository(NegocioEntity).save(negocio);

    if (previousLogoUrl) {
      await this.storage.deleteByPublicUrl(previousLogoUrl);
    }

    return this.serializeWithPlantilla(saved);
  }

  async obtenerLogoInline(usuarioId: number) {
    const negocio = await this.ensureNegocioEntity(usuarioId);
    const dataUrl = await this.storage.getManagedImageAsDataUrl(negocio.logoUrl);
    return { dataUrl: dataUrl || null };
  }

  async actualizar(
    usuarioId: number,
    dto: UpdateNegocioDto,
    marcarOnboardingCompleto = false,
  ) {
    if (marcarOnboardingCompleto && !dto.nombre?.trim()) {
      throw new BadRequestException(
        'Ingresa el nombre de tu negocio o nombre profesional.',
      );
    }

    const repo = this.db.getRepository(NegocioEntity);
    let negocio = await repo.findOne({
      where: { usuarioId, isActive: 1 },
    });

    if (!negocio) {
      const plantillaDefecto = await this.plantillas.obtenerDefecto();
      negocio = repo.create({
        usuarioId,
        plantillaId: plantillaDefecto ? Number(plantillaDefecto.id) : null,
        siguienteConsecutivo: 1,
        createdBy: usuarioId,
        isActive: 1,
      });
    }

    const previousLogoUrl = negocio.logoUrl;

    if (dto.plantillaId !== undefined || dto.plantillaPdf !== undefined) {
      const resolved = await this.plantillas.resolverParaUsuario(
        usuarioId,
        { plantillaId: dto.plantillaId, codigo: dto.plantillaPdf },
        true,
      );
      negocio.plantillaId = resolved.id;
    }

    if (dto.nombre !== undefined) negocio.nombre = dto.nombre.trim();
    if (dto.razonSocial !== undefined)
      negocio.razonSocial = dto.razonSocial.trim() || null;
    if (dto.cedulaJuridica !== undefined)
      negocio.cedulaJuridica = dto.cedulaJuridica.trim() || null;
    if (dto.telefonoWhatsapp !== undefined)
      negocio.telefonoWhatsapp = dto.telefonoWhatsapp.trim() || null;
    if (dto.correo !== undefined) negocio.correo = dto.correo?.trim() || null;
    if (dto.direccion !== undefined) negocio.direccion = dto.direccion?.trim() || null;
    if (dto.pais !== undefined) negocio.pais = dto.pais.trim().toUpperCase();
    if (dto.moneda !== undefined)
      negocio.moneda = dto.moneda.trim().toUpperCase();
    if (dto.simboloMoneda !== undefined)
      negocio.simboloMoneda = dto.simboloMoneda.trim() || '₡';
    if (dto.terminoDocumento !== undefined)
      negocio.terminoDocumento = dto.terminoDocumento;
    if (dto.impuestoNombre !== undefined)
      negocio.impuestoNombre = dto.impuestoNombre.trim() || null;
    if (dto.impuestoPorcentaje !== undefined)
      negocio.impuestoPorcentaje = Number(dto.impuestoPorcentaje);
    if (dto.aplicaImpuestoDefecto !== undefined)
      negocio.aplicaImpuestoDefecto = dto.aplicaImpuestoDefecto ? 1 : 0;
    if (dto.datosPago !== undefined)
      negocio.datosPago = dto.datosPago.trim() || null;
    if (dto.logoUrl !== undefined) negocio.logoUrl = dto.logoUrl.trim() || null;
    if (dto.garantiaDefecto !== undefined)
      negocio.garantiaDefecto = dto.garantiaDefecto.trim() || null;
    if (dto.vendedorDefecto !== undefined)
      negocio.vendedorDefecto = dto.vendedorDefecto.trim() || null;
    if (dto.notaLegalDefecto !== undefined)
      negocio.notaLegalDefecto = dto.notaLegalDefecto.trim() || null;
    if (dto.colorPrimario !== undefined)
      negocio.colorPrimario = dto.colorPrimario?.trim() || null;
    if (dto.plantillaConfig !== undefined)
      negocio.plantillaConfig = serializeJsonRecord(dto.plantillaConfig);
    if (dto.validezDiasDefecto !== undefined)
      negocio.validezDiasDefecto = Number(dto.validezDiasDefecto);

    negocio.modifiedBy = usuarioId;
    const saved = await repo.save(negocio);

    if (
      dto.logoUrl !== undefined &&
      previousLogoUrl &&
      previousLogoUrl !== saved.logoUrl
    ) {
      await this.storage.deleteByPublicUrl(previousLogoUrl);
    }

    if (marcarOnboardingCompleto) {
      await this.db.getRepository(UsuarioEntity).update(usuarioId, {
        onboardingCompleto: 1,
        modifiedBy: usuarioId,
      });
    }

    return this.serializeWithPlantilla(saved);
  }

  private async serializeWithPlantilla(negocio: NegocioEntity) {
    const plantilla = negocio.plantillaId
      ? await this.plantillas.obtenerPorId(Number(negocio.plantillaId))
      : await this.plantillas.obtenerDefecto();

    const plantillaCodigo = plantilla?.codigo
      ? normalizePdfTemplate(plantilla.codigo)
      : DEFAULT_PDF_TEMPLATE;

    return {
      id: Number(negocio.id),
      usuarioId: Number(negocio.usuarioId),
      plantillaId: plantilla ? Number(plantilla.id) : negocio.plantillaId ? Number(negocio.plantillaId) : null,
      plantillaPdf: plantillaCodigo,
      nombre: negocio.nombre ?? '',
      razonSocial: negocio.razonSocial ?? '',
      cedulaJuridica: negocio.cedulaJuridica ?? '',
      telefonoWhatsapp: negocio.telefonoWhatsapp ?? '',
      correo: negocio.correo ?? '',
      direccion: negocio.direccion ?? '',
      pais: negocio.pais ?? 'CR',
      moneda: negocio.moneda ?? 'CRC',
      simboloMoneda: negocio.simboloMoneda ?? '₡',
      terminoDocumento: negocio.terminoDocumento ?? 'PROFORMA',
      impuestoNombre: negocio.impuestoNombre ?? 'IVA',
      impuestoPorcentaje: Number(negocio.impuestoPorcentaje ?? 13),
      aplicaImpuestoDefecto: Boolean(negocio.aplicaImpuestoDefecto),
      datosPago: negocio.datosPago ?? '',
      logoUrl: negocio.logoUrl ?? '',
      garantiaDefecto: negocio.garantiaDefecto ?? '',
      vendedorDefecto: negocio.vendedorDefecto ?? '',
      notaLegalDefecto: negocio.notaLegalDefecto ?? '',
      colorPrimario: negocio.colorPrimario ?? '',
      plantillaConfig: parseJsonRecord(negocio.plantillaConfig),
      validezDiasDefecto: Number(negocio.validezDiasDefecto ?? 15),
      siguienteConsecutivo: Number(negocio.siguienteConsecutivo ?? 1),
    };
  }
}
