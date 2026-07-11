import { Controller, Get, Param, Req } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { RequestWithContext } from '../common/types/request-with-context';
import { Public } from '../common/decorators/public.decorator';
import { CategoriesService } from './categories.service';
import {
  CategoriesEnvelopeDto,
  SubcategoriesEnvelopeDto,
} from './dto/category-response.dto';

@ApiTags('categories')
@Public()
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @ApiOkResponse({ type: CategoriesEnvelopeDto })
  async listCategories(@Req() request: RequestWithContext): Promise<CategoriesEnvelopeDto> {
    return {
      success: true,
      data: await this.categoriesService.listCategories(),
      requestId: request.requestId,
    };
  }

  @Get(':id/subcategories')
  @ApiOkResponse({ type: SubcategoriesEnvelopeDto })
  async listSubcategories(
    @Param('id') id: string,
    @Req() request: RequestWithContext,
  ): Promise<SubcategoriesEnvelopeDto> {
    return {
      success: true,
      data: await this.categoriesService.listSubcategories(id),
      requestId: request.requestId,
    };
  }
}
