import { Router, Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// POST /auth/register
router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await authService.register(req.body);
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
});

// POST /auth/login
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    const result = await authService.login(email, password, res);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

// POST /auth/logout (requires authentication)
router.post('/logout', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    authService.logout(res);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// POST /auth/refresh
router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies?.refreshToken;
    const result = await authService.refresh(token);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
