import 'reflect-metadata';
import { validateSync } from 'class-validator';
import { CategoryOrderDto } from '../src/pilot-ops/dto/pilot-ops.dto';
import { PilotOpsService } from '../src/pilot-ops/pilot-ops.service';

describe('PilotOps category display order', () => {
  const category = { update: jest.fn() };
  const service = new PilotOpsService(
    { category } as never,
    {} as never,
    {} as never,
    {} as never,
  );

  beforeEach(() => jest.clearAllMocks());

  it('updates only sortOrder for an authorized admin route service call', async () => {
    category.update.mockResolvedValue({ id: 'category-id', sortOrder: 7 });

    await expect(service.updateCategoryOrder('category-id', 7)).resolves.toEqual({
      id: 'category-id', sortOrder: 7,
    });
    expect(category.update).toHaveBeenCalledWith({
      where: { id: 'category-id' },
      data: { sortOrder: 7 },
      select: { id: true, nameAr: true, slug: true, sortOrder: true },
    });
  });

  it('uses the existing DTO validation bounds for display order', async () => {
    const valid = new CategoryOrderDto();
    valid.sortOrder = 0;
    expect(validateSync(valid)).toHaveLength(0);
    const invalid = new CategoryOrderDto();
    invalid.sortOrder = -1;
    expect(validateSync(invalid)).not.toHaveLength(0);
  });
});
