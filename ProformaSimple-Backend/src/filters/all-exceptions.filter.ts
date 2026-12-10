import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(error: unknown, host: ArgumentsHost) {
    const status = error instanceof HttpException ? error.getStatus() : 500;

    if (status === 500) {
      this.logger.error(
        error instanceof Error ? error.message : 'Error interno del servidor',
        error instanceof Error ? error.stack : undefined,
      );
    }

    const detail =
      error instanceof HttpException
        ? error.getResponse()
        : 'Error interno del servidor';

    const message =
      typeof detail === 'string'
        ? detail
        : (detail as { message?: string | string[] })?.message ||
          'No se pudo completar la operación';

    host
      .switchToHttp()
      .getResponse<Response>()
      .status(status)
      .json({
        statusCode: status,
        message,
        timestamp: new Date().toISOString(),
      });
  }
}
