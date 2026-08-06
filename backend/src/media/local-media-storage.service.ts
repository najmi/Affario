import { randomUUID } from 'crypto';
import { Buffer } from 'buffer';
import { mkdir, readFile, unlink, writeFile } from 'fs/promises';
import { extname, join } from 'path';
import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { mediaRoot } from './media-root';

export interface StoredMediaFile {
  filename: string;
  storageKey: string;
  imageUrl: string;
}

export interface UploadedImageFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface MediaStorage {
  save(file: UploadedImageFile): Promise<StoredMediaFile>;
}

const extensions: Record<string, string[]> = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
};

@Injectable()
export class LocalMediaStorageService implements MediaStorage {
  constructor(private readonly config: ConfigService) {}
  private get directory() { return mediaRoot(this.config.get<string>('media.uploadRoot')); }
  async save(file: UploadedImageFile): Promise<StoredMediaFile> {
    this.assertFile(file);
    const extension = extensions[file.mimetype][0];
    const filename = `${randomUUID()}${extension}`;
    const directory = this.directory;
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, filename), file.buffer, { flag: 'wx' });
    return {
      filename,
      storageKey: filename,
      imageUrl: `/uploads/${filename}`,
    };
  }

  async read(storageKey: string): Promise<Buffer> {
    return readFile(join(this.directory, storageKey));
  }

  async saveProcessed(buffer: Buffer): Promise<StoredMediaFile> {
    const filename = `${randomUUID()}.webp`;
    const directory = this.directory;
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, filename), buffer, { flag: 'wx' });
    return { filename, storageKey: filename, imageUrl: `/uploads/${filename}` };
  }

  async remove(storageKey: string): Promise<void> {
    try {
      await unlink(join(this.directory, storageKey));
    } catch (error: unknown) {
      if (!(error instanceof Error) || !('code' in error) || error.code !== 'ENOENT') {
        throw error;
      }
    }
  }

  private assertFile(file: UploadedImageFile): void {
    const allowedExtensions = extensions[file.mimetype];
    const originalExtension = extname(file.originalname).toLowerCase();
    if (!allowedExtensions?.includes(originalExtension) || !this.matchesSignature(file)) {
      throw new BadRequestException();
    }
  }

  private matchesSignature(file: UploadedImageFile): boolean {
    const buffer = file.buffer;
    if (file.mimetype === 'image/jpeg') {
      return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    }
    if (file.mimetype === 'image/png') {
      return (
        buffer.length >= 8 &&
        buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
      );
    }
    return (
      file.mimetype === 'image/webp' &&
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
}
