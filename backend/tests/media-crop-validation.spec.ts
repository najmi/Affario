import 'reflect-metadata';
import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ProcessStoreMediaDto } from '../src/media/dto/media.dto';

describe('store-media crop DTO', () => {
  const sourceMediaId = '00000000-0000-4000-8000-000000000001';

  const createDto = (
    purpose: 'store_logo' | 'store_cover',
    crop: {
      x: number;
      y: number;
      width: number;
      height: number;
    },
  ) =>
    plainToInstance(ProcessStoreMediaDto, {
      sourceMediaId,
      purpose,
      crop,
    });

  it('accepts valid normalized store_logo crop', async () => {
    const errors = await validate(
      createDto('store_logo', {
        x: 0,
        y: 0,
        width: 1,
        height: 1,
      }),
    );

    expect(errors).toHaveLength(0);
  });

  it('accepts valid normalized store_cover crop', async () => {
    const errors = await validate(
      createDto('store_cover', {
        x: 0.1,
        y: 0.2,
        width: 0.8,
        height: 0.4,
      }),
    );

    expect(errors).toHaveLength(0);
  });

  it.each([
    ['negative x', { x: -0.01, y: 0, width: 1, height: 1 }],
    ['negative y', { x: 0, y: -0.01, width: 1, height: 1 }],
    ['zero width', { x: 0, y: 0, width: 0, height: 1 }],
    ['zero height', { x: 0, y: 0, width: 1, height: 0 }],
    ['width greater than one', { x: 0, y: 0, width: 1.01, height: 1 }],
    ['height greater than one', { x: 0, y: 0, width: 1, height: 1.01 }],
  ])('rejects %s', async (_name, crop) => {
    const errors = await validate(createDto('store_logo', crop));

    expect(errors).not.toHaveLength(0);
  });
});