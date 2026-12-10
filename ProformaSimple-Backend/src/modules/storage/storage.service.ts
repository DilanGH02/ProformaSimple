import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Environment } from '../../config/environment';

const ALLOWED_IMAGE_MIME_TYPES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
};

export const MAX_LOGO_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export interface UploadedImageFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
}

function slugifyBusinessName(name?: string | null): string {
  const clean = String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 50);
  return clean || 'negocio';
}

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly client: S3Client | null;
  private readonly bucket: string;
  private readonly publicUrl: string;

  constructor(private readonly config: ConfigService<Environment, true>) {
    const endpoint = this.config.get('r2Endpoint', { infer: true });
    const accessKeyId = this.config.get('r2AccessKeyId', { infer: true });
    const secretAccessKey = this.config.get('r2SecretAccessKey', { infer: true });
    this.bucket = this.config.get('r2BucketName', { infer: true });
    this.publicUrl = this.config.get('r2PublicUrl', { infer: true });

    if (endpoint && accessKeyId && secretAccessKey && this.bucket && this.publicUrl) {
      this.client = new S3Client({
        region: 'auto',
        endpoint,
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
      });
    } else {
      this.client = null;
    }
  }

  isConfigured(): boolean {
    return this.client !== null;
  }

  isManagedUrl(url?: string | null): boolean {
    if (!url || !this.publicUrl) return false;
    return url.startsWith(`${this.publicUrl}/`);
  }

  extractKey(url?: string | null): string | null {
    if (!url || !this.isManagedUrl(url)) return null;
    const rawKey = url.slice(this.publicUrl.length + 1).split('?')[0];
    return rawKey ? decodeURIComponent(rawKey) : null;
  }

  /**
   * Sube la imagen del negocio a su carpeta propia en R2:
   *   {nombrenegocio}_{negocioId}/{nombrenegocio}_{consecutivo}.{ext}
   * Sobreescribe el mismo archivo al actualizar para evitar archivos duplicados.
   */
  async uploadBusinessLogo(
    negocio: { id: number; nombre?: string | null },
    file?: UploadedImageFile,
    consecutivo = 1,
  ): Promise<{ url: string; key: string }> {
    if (!this.client) {
      throw new ServiceUnavailableException(
        'Cloudflare R2 no está configurado en el servidor. Define R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME y R2_PUBLIC_URL en el .env del backend.',
      );
    }

    if (!file || !file.buffer?.length) {
      throw new BadRequestException('Selecciona una imagen válida para subir.');
    }

    const mime = String(file.mimetype || '').toLowerCase();
    const ext = ALLOWED_IMAGE_MIME_TYPES[mime];
    if (!ext) {
      throw new BadRequestException(
        'Formato de imagen no permitido. Usa PNG, JPG o WebP.',
      );
    }

    if (file.size > MAX_LOGO_UPLOAD_BYTES) {
      throw new BadRequestException('El logo debe pesar como máximo 5 MB.');
    }

    const slug = slugifyBusinessName(negocio.nombre);
    const folder = `${slug}_${negocio.id}`;
    const key = `${folder}/${slug}_${consecutivo}.${ext}`;

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: file.buffer,
        ContentType: mime === 'image/jpg' ? 'image/jpeg' : mime,
        CacheControl: 'public, max-age=3600, must-revalidate',
      }),
    );

    return {
      key,
      url: `${this.publicUrl}/${key}?v=${Date.now()}`,
    };
  }

  async deleteByPublicUrl(url?: string | null): Promise<void> {
    if (!this.client || !url) return;
    const key = this.extractKey(url);
    if (!key) return;
    try {
      await this.client.send(
        new DeleteObjectCommand({
          Bucket: this.bucket,
          Key: key,
        }),
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.warn(`No se pudo eliminar objeto previo de R2 (${key}): ${msg}`);
    }
  }

  async getManagedImageAsDataUrl(url?: string | null): Promise<string | null> {
    if (!url) return null;
    if (url.startsWith('data:image/')) return url;

    if (this.client && this.isManagedUrl(url)) {
      const key = this.extractKey(url);
      if (!key) return null;
      try {
        const res = await this.client.send(
          new GetObjectCommand({
            Bucket: this.bucket,
            Key: key,
          }),
        );
        if (!res.Body) return null;
        const bytes = await res.Body.transformToByteArray();
        const contentType = res.ContentType || 'image/png';
        return `data:${contentType};base64,${Buffer.from(bytes).toString('base64')}`;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.logger.warn(`No se pudo leer objeto de R2 (${key}): ${msg}`);
        return null;
      }
    }

    return null;
  }
}
