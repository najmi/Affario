import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Sharp, SharpOptions } from 'sharp';

// sharp is CommonJS-only; a typed require keeps its call signature without esModuleInterop.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const sharp = require('sharp') as (input: Buffer, options?: SharpOptions) => Sharp;
import { AbuseProtectionService } from '../abuse-protection/abuse-protection.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuthPrincipal } from '../common/types/auth-principal';
import { PrismaService } from '../database/prisma.service';
import {
  LocalMediaStorageService,
  UploadedImageFile,
} from './local-media-storage.service';
import { MediaPurpose, ProcessStoreMediaDto } from './dto/media.dto';

interface RequestContext {
  requestId?: string;
  ipAddress?: string;
  userAgent?: string;
}

const maxImageSizeBytes = 3 * 1024 * 1024;
const allowedImageMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
const maxImageDimension = 6000;
const imageTooLargeMessage =
  'حجم الصورة كبير. يرجى اختيار صورة لا تتجاوز 3MB.';
const unsupportedImageTypeMessage =
  'صيغة الصورة غير مدعومة. الصيغ المسموحة: JPG, PNG, WEBP.';

@Injectable()
export class MediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: LocalMediaStorageService,
    private readonly abuse: AbuseProtectionService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async upload(
    user: AuthPrincipal,
    file: UploadedImageFile | undefined,
    purpose: MediaPurpose,
    context: RequestContext,
  ) {
    if (!file) {
      throw new BadRequestException();
    }
    this.assertImageFile(file);
    this.assertUploader(user, purpose);
    await this.abuse.assertMediaUploadAllowed(user.id, context.ipAddress);
    const stored = await this.storage.save(file);
    const media = await this.prisma.mediaAsset.create({
      data: {
        uploadedByMerchantUserId: user.type === 'merchant' ? user.id : null,
        uploadedByAdminUserId: user.type === 'admin' ? user.id : null,
        ownerType: user.type,
        ownerId: user.id,
        usageType: purpose,
        originalFilename: file.originalname,
        sanitizedFilename: stored.filename,
        mimeType: file.mimetype,
        fileSizeBytes: file.size,
        storageProvider: 'local',
        storageKey: stored.storageKey,
        imageUrl: stored.imageUrl,
        status: 'uploaded',
      },
    });
    await this.record(user, context, 'media_uploaded', 'media_asset', media.id, {
      actorId: user.id,
      actorRole: user.role,
      purpose,
      mimeType: media.mimeType,
      sizeBytes: media.fileSizeBytes,
    });
    return this.response(media);
  }

  async assertLinkableMedia(
    user: AuthPrincipal,
    id: string,
    purpose: MediaPurpose,
  ) {
    const media = await this.prisma.mediaAsset.findFirst({
      where: { id, usageType: purpose, status: 'uploaded' },
    });
    if (!media) {
      throw new BadRequestException();
    }
    if (
      user.type === 'merchant' &&
      media.uploadedByMerchantUserId !== user.id
    ) {
      throw new ForbiddenException();
    }
    return media;
  }

  async processStoreMedia(
    user: AuthPrincipal,
    storeId: string,
    body: ProcessStoreMediaDto,
  ) {
    const source = await this.prisma.mediaAsset.findFirst({
      where: {
        id: body.sourceMediaId,
        usageType: body.purpose,
        status: 'uploaded',
        uploadedByMerchantUserId: user.id,
      },
    });
    if (!source) {
      throw new BadRequestException('تعذر العثور على الصورة المرفوعة.');
    }

    const sourceBuffer = await this.storage.read(source.storageKey);
    const metadata = await sharp(sourceBuffer, { failOn: 'error' }).metadata();
    this.assertProcessableImage(metadata.format, metadata.width, metadata.height, source.mimeType);
    const crop = this.cropPixels(metadata.width!, metadata.height!, body.purpose, body.crop);
    const plan = body.purpose === 'store_logo'
      ? { main: { width: 512, height: 512, usageType: 'store_logo' }, variant: { width: 128, height: 128, usageType: 'store_logo_thumb' } }
      : { main: { width: 1200, height: 600, usageType: 'store_cover' }, variant: { width: 600, height: 300, usageType: 'store_cover_card' } };

    const normalized = sharp(sourceBuffer, { failOn: 'error' }).rotate().extract(crop);
    const [mainBuffer, variantBuffer] = await Promise.all([
      normalized.clone().resize(plan.main.width, plan.main.height, { fit: 'cover' }).webp({ quality: 86, effort: 4 }).toBuffer(),
      normalized.clone().resize(plan.variant.width, plan.variant.height, { fit: 'cover' }).webp({ quality: 82, effort: 4 }).toBuffer(),
    ]);


    const written = [] as Awaited<ReturnType<LocalMediaStorageService['saveProcessed']>>[];
    try {
      written.push(await this.storage.saveProcessed(mainBuffer));
      written.push(await this.storage.saveProcessed(variantBuffer));
      const [main, variant, store] = await this.prisma.$transaction(async (transaction) => {
        const main = await transaction.mediaAsset.create({
          data: this.variantData(source, written[0], plan.main.usageType, storeId),
        });
        const variant = await transaction.mediaAsset.create({
          data: this.variantData(source, written[1], plan.variant.usageType, main.id),
        });
        const store = await transaction.store.update({
          where: { id: storeId },
          data: body.purpose === 'store_logo' ? { logoImageId: main.id } : { coverImageId: main.id },
        });
        return [main, variant, store] as const;
      });
      return { store, source, main, variant };
    } catch (error) {
      await Promise.all(written.map((file) => this.storage.remove(file.storageKey).catch(() => undefined)));
      throw error;
    }
  }

  async storeMediaUrls(id: string | null, purpose: 'store_logo' | 'store_cover') {
    if (!id) return { mainUrl: null, variantUrl: null };
    const main = await this.prisma.mediaAsset.findFirst({ where: { id, status: 'uploaded' } });
    if (!main) return { mainUrl: null, variantUrl: null };
    const variant = await this.prisma.mediaAsset.findFirst({
      where: {
        ownerType: 'store_media_variant',
        ownerId: main.id,
        usageType: purpose === 'store_logo' ? 'store_logo_thumb' : 'store_cover_card',
        status: 'uploaded',
      },
      orderBy: { createdAt: 'desc' },
      select: { imageUrl: true },
    });
    return { mainUrl: main.imageUrl, variantUrl: variant?.imageUrl ?? null };
  }

  async storeMediaUrlsBatch(
    ids: string[],
    purpose: 'store_logo' | 'store_cover',
  ) {
    const media = new Map<string, { mainUrl: string; variantUrl: string | null }>();
    if (!ids.length) return media;

    const variantUsage =
      purpose === 'store_logo' ? 'store_logo_thumb' : 'store_cover_card';
    const rows = await this.prisma.$queryRaw<
      Array<{ id: string; mainUrl: string; variantUrl: string | null }>
    >(Prisma.sql`
      SELECT main.id, main.image_url AS "mainUrl", variant.image_url AS "variantUrl"
      FROM media_assets AS main
      LEFT JOIN LATERAL (
        SELECT image_url
        FROM media_assets
        WHERE owner_id = main.id AND owner_type = 'store_media_variant'
          AND usage_type = ${variantUsage} AND status = 'uploaded'
        ORDER BY created_at DESC, id DESC
        LIMIT 1
      ) AS variant ON true
      WHERE main.status = 'uploaded'
        AND main.id IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`))})
    `);
    for (const { id, mainUrl, variantUrl } of rows) {
      media.set(id, { mainUrl, variantUrl });
    }
    return media;
  }

  async storeLogoUrls(ids: string[]) {
    return this.storeMediaUrlsBatch(ids, 'store_logo');
  }

  private assertImageFile(file: UploadedImageFile): void {
    if (file.size > maxImageSizeBytes) {
      throw new BadRequestException(imageTooLargeMessage);
    }
    if (!allowedImageMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(unsupportedImageTypeMessage);
    }
  }

  private assertProcessableImage(
    format: string | undefined,
    width: number | undefined,
    height: number | undefined,
    mimeType: string,
  ): void {
    const expectedFormat = mimeType === 'image/jpeg' ? 'jpeg' : mimeType.replace('image/', '');
    if (format !== expectedFormat || !width || !height || width > maxImageDimension || height > maxImageDimension) {
      throw new BadRequestException('الصورة غير صالحة للمعالجة أو أبعادها كبيرة جداً.');
    }
  }

  private cropPixels(
    width: number,
    height: number,
    purpose: 'store_logo' | 'store_cover',
    crop: ProcessStoreMediaDto['crop'],
  ) {
    const targetRatio = purpose === 'store_logo' ? 1 : 2;
    const normalized = crop ?? this.centerCrop(width, height, targetRatio);
    const pixelRatio =
      (normalized.width * width) / (normalized.height * height);

    if (
      normalized.x + normalized.width > 1 ||
      normalized.y + normalized.height > 1 ||
      Math.abs(pixelRatio - targetRatio) > 0.02
    ) {
      throw new BadRequestException('تحديد القص غير صالح.');
    }
    const left = Math.floor(normalized.x * width);
    const top = Math.floor(normalized.y * height);
    const cropWidth = Math.max(1, Math.floor(normalized.width * width));
    const cropHeight = Math.max(1, Math.floor(normalized.height * height));
    if (left + cropWidth > width || top + cropHeight > height) throw new BadRequestException('تحديد القص غير صالح.');
    return { left, top, width: cropWidth, height: cropHeight };
  }

  private centerCrop(width: number, height: number, ratio: number) {
    const sourceRatio = width / height;
    if (sourceRatio > ratio) {
      const cropWidth = ratio / sourceRatio;
      return { x: (1 - cropWidth) / 2, y: 0, width: cropWidth, height: 1 };
    }
    const cropHeight = sourceRatio / ratio;
    return { x: 0, y: (1 - cropHeight) / 2, width: 1, height: cropHeight };
  }

  private variantData(
    source: Awaited<ReturnType<PrismaService['mediaAsset']['findFirstOrThrow']>>,
    stored: Awaited<ReturnType<LocalMediaStorageService['saveProcessed']>>,
    usageType: string,
    ownerId: string,
  ): Prisma.MediaAssetCreateInput {
    return {
      uploadedByMerchantUserId: source.uploadedByMerchantUserId,
      ownerType: 'store_media_variant',
      ownerId,
      usageType,
      originalFilename: source.originalFilename,
      sanitizedFilename: stored.filename,
      mimeType: 'image/webp',
      fileSizeBytes: 0,
      storageProvider: 'local',
      storageKey: stored.storageKey,
      imageUrl: stored.imageUrl,
      status: 'uploaded',
    };
  }

  async imageUrl(id: string | null): Promise<string | null> {
    if (!id) {
      return null;
    }
    const media = await this.prisma.mediaAsset.findFirst({
      where: { id, status: 'uploaded' },
      select: { imageUrl: true },
    });
    return media?.imageUrl ?? null;
  }

  response(media: Awaited<ReturnType<PrismaService['mediaAsset']['findFirstOrThrow']>>) {
    return {
      id: media.id,
      purpose: media.usageType,
      mimeType: media.mimeType,
      sizeBytes: media.fileSizeBytes,
      imageUrl: media.imageUrl,
      createdAt: media.createdAt,
    };
  }

  async record(
    user: AuthPrincipal,
    context: RequestContext,
    action: string,
    entityType: string,
    entityId: string,
    newValue: Prisma.InputJsonObject,
  ): Promise<void> {
    const event = {
      action,
      principal: user,
      entityType,
      entityId,
      newValue: {
        actorId: user.id,
        actorRole: user.role,
        ...newValue,
      },
      requestId: context.requestId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    };
    if (user.type === 'admin') {
      await this.auditLogs.recordAdminAction(event);
    } else {
      await this.auditLogs.recordMerchantAction(event);
    }
  }

  private assertUploader(user: AuthPrincipal, purpose: MediaPurpose): void {
    const isStoreIdentityMedia = ['store_logo', 'store_cover'].includes(purpose);
    const allowed =
      (user.type === 'merchant' &&
        (user.role === 'merchant_owner' ||
          (user.role === 'merchant_staff' && !isStoreIdentityMedia))) ||
      (user.type === 'admin' && ['admin', 'super_admin'].includes(user.role));
    if (!allowed) {
      throw new ForbiddenException();
    }
  }
}
