import { Module } from '@nestjs/common';
import { StoreSuggestionsController } from './store-suggestions.controller';

@Module({
  controllers: [StoreSuggestionsController],
})
export class StoreSuggestionsModule {}
