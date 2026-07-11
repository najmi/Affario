import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { Public } from '../common/decorators/public.decorator';

export class StoreSuggestionDto {
  @IsString()
  @MaxLength(120)
  suggestedStoreName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

@ApiTags('store-suggestions')
@Public()
@Controller('store-suggestions')
export class StoreSuggestionsController {
  @Post()
  createStoreSuggestion(@Body() _body: StoreSuggestionDto) {
    return {
      status: 'stub',
      message: 'Store suggestion endpoint registered. Persistence is scheduled for a later sprint.',
    };
  }
}
