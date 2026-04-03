import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { AppError, ErrorCodes } from '../lib/errors';

export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError(401, ErrorCodes.UNAUTHORIZED, 'Authentication required'));
    }

    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, ErrorCodes.FORBIDDEN, 'Insufficient permissions'));
    }

    next();
  };
}
