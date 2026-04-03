import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError, ErrorCodes } from '../lib/errors';
import { JwtPayload } from '../types';

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError(401, ErrorCodes.UNAUTHORIZED, 'Authentication required'));
  }

  const token = authHeader.slice(7);

  try {
    const secret = process.env.ACCESS_TOKEN_SECRET;
    if (!secret) {
      return next(new AppError(500, ErrorCodes.INTERNAL_ERROR, 'An unexpected error occurred'));
    }

    const payload = jwt.verify(token, secret) as JwtPayload;
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    next(new AppError(401, ErrorCodes.UNAUTHORIZED, 'Authentication required'));
  }
}
