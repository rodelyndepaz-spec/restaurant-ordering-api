import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { QueryFailedError } from 'typeorm';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errors: string[] = [];

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else {
        const b = body as { message?: string | string[]; error?: string };
        if (Array.isArray(b.message)) {
          message = b.error ?? 'Validation failed';
          errors = b.message;
        } else {
          message = b.message ?? exception.message;
        }
      }
      if (statusCode === HttpStatus.TOO_MANY_REQUESTS) {
        message = 'Too many requests. Please try again later.';
      }
    } else if (exception instanceof QueryFailedError) {
      const code = (exception as QueryFailedError & { code?: string }).code;
      if (code === 'ER_DUP_ENTRY') {
        statusCode = HttpStatus.CONFLICT;
        message = 'A record with the same unique value already exists';
      } else if (code === 'ER_ROW_IS_REFERENCED_2' || code === 'ER_ROW_IS_REFERENCED') {
        statusCode = HttpStatus.CONFLICT;
        message = 'Record is still referenced by other records';
      } else if (code === 'ER_NO_REFERENCED_ROW_2') {
        statusCode = HttpStatus.UNPROCESSABLE_ENTITY;
        message = 'Referenced record does not exist';
      } else {
        this.logger.error(exception.message);
      }
    } else {
      this.logger.error(exception);
    }

    if (errors.length === 0) errors = [message];

    res.status(statusCode).json({
      success: false,
      statusCode,
      message,
      errors,
      timestamp: new Date().toISOString(),
    });
  }
}
