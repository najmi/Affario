import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { StoreSuggestionDto } from '../src/store-suggestions/store-suggestions.controller';

describe('validation rules', () => {
  it('rejects an overlong store suggestion name', async () => {
    const dto = plainToInstance(StoreSuggestionDto, {
      suggestedStoreName: 'x'.repeat(121),
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('suggestedStoreName');
  });
});
