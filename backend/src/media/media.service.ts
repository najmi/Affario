import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AbuseProtectionService } from '../abuse-protection/abuse-protection.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuthPrincipal } from '../common/types/auth-principal';
import { PrismaService } from '../database/prisma.service';
import {
  LocalMediaStorageService,
  UploadedImageFile,
} from './local-media-storage.service';
import { MediaPurpose } from './dto/media.dto';

interface RequestContext {
  requestId?: string;
  ipAddress?: string;
  userAgent?: string;
}

const maxImageSizeBytes = 3 * 1024 * 1024;
const allowedImageMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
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
    this.assertUploader(user);
    this.abuse.assertMediaUploadAllowed(user.id, context.ipAddress);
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

  private assertImageFile(file: UploadedImageFile): void {
    if (file.size > maxImageSizeBytes) {
      throw new BadRequestException(imageTooLargeMessage);
    }
    if (!allowedImageMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(unsupportedImageTypeMessage);
    }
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

  private assertUploader(user: AuthPrincipal): void {
    const allowed =
      (user.type === 'merchant' && ['merchant_owner', 'merchant_staff'].includes(user.role)) ||
      (user.type === 'admin' && ['admin', 'super_admin'].includes(user.role));
    if (!allowed) {
      throw new ForbiddenException();
    }
  }
}
