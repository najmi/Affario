import {
  Body,
  Controller,
  Post,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { SWAGGER_ACCESS_TOKEN } from '../common/constants/swagger.constants';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import { RequestWithContext } from '../common/types/request-with-context';
import { UploadMediaDto } from './dto/media.dto';
import { UploadedImageFile } from './local-media-storage.service';
import { MediaService } from './media.service';

@ApiTags('media')
@ApiBearerAuth(SWAGGER_ACCESS_TOKEN)
@Controller('media')
@Roles('merchant_owner', 'merchant_staff', 'admin', 'super_admin')
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Post('uploads')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 3 * 1024 * 1024, files: 1 },
    }),
  )
  async upload(
    @CurrentUser() user: AuthPrincipal,
    @UploadedFile() file: UploadedImageFile | undefined,
    @Body() body: UploadMediaDto,
    @Req() request: RequestWithContext,
  ) {
    return {
      success: true,
      data: await this.media.upload(user, file, body.purpose, this.context(request)),
      requestId: request.requestId,
    };
  }

  private context(request: RequestWithContext) {
    return {
      requestId: request.requestId,
      ipAddress: request.ip,
      userAgent: request.header('user-agent'),
    };
  }
}
