import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { RequestWithContext } from '../types/request-with-context';

type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'FILE_TOO_LARGE'
  | 'UNSUPPORTED_FILE_TYPE'
  | 'INTERNAL_ERROR';

const statusCodeMap: Record<number, ApiErrorCode> = {
  [HttpStatus.BAD_REQUEST]: 'VALIDATION_ERROR',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.CONFLICT]: 'CONFLICT',
  [HttpStatus.TOO_MANY_REQUESTS]: 'RATE_LIMITED',
  [HttpStatus.PAYLOAD_TOO_LARGE]: 'FILE_TOO_LARGE',
  [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: 'UNSUPPORTED_FILE_TYPE',
};

const safeMessages: Record<ApiErrorCode, string> = {
  VALIDATION_ERROR: 'تأكد من اكتمال البيانات وحاول مرة أخرى.',
  UNAUTHORIZED: 'يرجى تسجيل الدخول للمتابعة.',
  FORBIDDEN: 'لا تملك صلاحية تنفيذ هذه العملية.',
  NOT_FOUND: 'العنصر المطلوب غير موجود.',
  CONFLICT: 'تم رفض العملية بسبب حالة غير صالحة.',
  RATE_LIMITED: 'تم إرسال طلبات كثيرة. حاول لاحقاً.',
  FILE_TOO_LARGE: 'حجم الملف كبير جداً.',
  UNSUPPORTED_FILE_TYPE: 'نوع الملف غير مدعوم.',
  INTERNAL_ERROR: 'حدث خطأ غير متوقع. حاول مرة أخرى.',
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithContext>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;
    const code = statusCodeMap[status] ?? 'INTERNAL_ERROR';

    response.status(status).json({
      error: {
        code,
        message: safeMessages[code],
        details: this.getValidationDetails(exception),
        requestId: request.requestId,
      },
    });
  }

  private getValidationDetails(exception: unknown): unknown[] {
    if (!(exception instanceof HttpException)) {
      return [];
    }

    const payload = exception.getResponse();
    if (
      typeof payload === 'object' &&
      payload !== null &&
      'message' in payload &&
      Array.isArray(payload.message)
    ) {
      return payload.message;
    }

    return [];
  }
}
