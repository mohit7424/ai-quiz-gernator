import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import logger from '../utils/logger';
import { config } from '../config';

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (res.headersSent) {
    return next(err);
  }

  const isValidationError = err instanceof ZodError;
  const status = isValidationError ? 400 : err.status || 500;
  const message = isValidationError ? 'Invalid request payload' : err.message || 'Internal Server Error';

  logger.error(`${status} - ${message} - ${req.originalUrl} - ${req.method} - ${req.ip}`);

  if (config.NODE_ENV === 'development') {
    logger.error(err.stack);
    if (err.cause) {
      logger.error('Caused by:', err.cause);
    }
  }

  res.status(status).json({
    success: false,
    status,
    message,
    ...(isValidationError && { errors: err.flatten() }),
    ...(config.NODE_ENV === 'development' && { stack: err.stack }),
  });
};
