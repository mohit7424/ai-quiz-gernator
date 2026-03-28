import { NextFunction, Request, Response } from 'express';
import connection from '../utils/queue';

type KeyBuilder = (req: Request) => string;

function createRedisRateLimiter(options: {
  windowMs: number;
  max: number;
  keyPrefix: string;
  message: string;
  keyBuilder?: KeyBuilder;
}) {
  const keyBuilder = options.keyBuilder ?? ((req: Request) => req.ip);

  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rateLimitKey = `${options.keyPrefix}:${keyBuilder(req)}`;
      const current = await connection.incr(rateLimitKey);

      if (current === 1) {
        await connection.pexpire(rateLimitKey, options.windowMs);
      }

      const ttl = await connection.pttl(rateLimitKey);
      const retryAfter = ttl > 0 ? Math.ceil(ttl / 1000) : Math.ceil(options.windowMs / 1000);

      res.setHeader('X-RateLimit-Limit', options.max.toString());
      res.setHeader('X-RateLimit-Remaining', Math.max(options.max - current, 0).toString());

      if (current > options.max) {
        res.setHeader('Retry-After', retryAfter.toString());
        return res.status(429).json({
          success: false,
          message: options.message,
        });
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

export const authRateLimiter = createRedisRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyPrefix: 'ratelimit:auth',
  message: 'Too many login attempts, please try again after 15 minutes',
});

export const adaptiveRateLimiter = createRedisRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 60,
  keyPrefix: 'ratelimit:adaptive',
  message: 'Personalized quiz limit reached. Please try again later.',
  keyBuilder: (req) => {
    const studentId = (req as Request & { user?: { student_id?: string } }).user?.student_id;
    return studentId ?? req.ip ?? 'unknown';
  },
});
