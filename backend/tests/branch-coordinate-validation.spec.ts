import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  BranchMutationDto,
  PartialBranchMutationDto,
} from '../src/merchant/dto/merchant-api.dto';

const createBranchPayload = {
  name: 'Affario branch',
  cityId: '00000000-0000-4000-8003-000000000001',
  address: 'Tripoli',
};

async function branchValidationErrors(
  dto: typeof BranchMutationDto | typeof PartialBranchMutationDto,
  coordinates: { latitude?: number | null; longitude?: number | null },
) {
  return validate(
    plainToInstance(dto, {
      ...(dto === BranchMutationDto ? createBranchPayload : {}),
      ...coordinates,
    }),
  );
}

describe.each([
  ['branch creation', BranchMutationDto],
  ['branch update', PartialBranchMutationDto],
] as const)('%s coordinate validation', (_label, dto) => {
  it('accepts both coordinates when absent', async () => {
    const errors = await branchValidationErrors(dto, {});

    expect(errors).toHaveLength(0);
  });

  it('accepts both valid coordinates', async () => {
    const errors = await branchValidationErrors(dto, {
      latitude: 32.8872,
      longitude: 13.1913,
    });

    expect(errors).toHaveLength(0);
  });

  it('rejects latitude without longitude', async () => {
    const errors = await branchValidationErrors(dto, { latitude: 32.8872 });

    expect(errors.map((error) => error.property)).toContain('coordinatePair');
  });

  it('rejects longitude without latitude', async () => {
    const errors = await branchValidationErrors(dto, { longitude: 13.1913 });

    expect(errors.map((error) => error.property)).toContain('coordinatePair');
  });
});
