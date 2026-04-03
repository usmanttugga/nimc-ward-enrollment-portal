import { Router, Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service';
import { emailService } from '../services/email.service';
import { authenticate } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';

const router = Router();

const adminOnly = [authenticate, requireRole('ADMIN')];

// GET /users
router.get('/', ...adminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const users = await authService.listUsers();
    res.status(200).json(users);
  } catch (err) {
    next(err);
  }
});

// PATCH /users/:id/approve
router.patch('/:id/approve', ...adminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await authService.approveUser(req.params.id);
    await emailService.sendAccountApprovedToFep(user.email, user.fullName);
    res.status(200).json(user);
  } catch (err) {
    next(err);
  }
});

// PATCH /users/:id/deactivate
router.patch('/:id/deactivate', ...adminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await authService.deactivateUser(req.params.id);
    res.status(200).json(user);
  } catch (err) {
    next(err);
  }
});

// PATCH /users/:id
router.patch('/:id', ...adminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await authService.updateUser(req.params.id, req.body);
    res.status(200).json(user);
  } catch (err) {
    next(err);
  }
});

export default router;
