import { Router, Request, Response, NextFunction } from 'express';
import { enrollmentService } from '../services/enrollment.service';
import { authenticate } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';

const router = Router();

const fepOnly = [authenticate, requireRole('FEP')];
const adminOnly = [authenticate, requireRole('ADMIN')];

// POST /enrollments
router.post('/', ...fepOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const enrollment = await enrollmentService.submit(req.user!.id, req.body);
    res.status(201).json(enrollment);
  } catch (err) {
    next(err);
  }
});

// GET /enrollments/me
router.get('/me', ...fepOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 20;
    const result = await enrollmentService.getHistory(req.user!.id, page, pageSize);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

// GET /enrollments/:id
router.get('/:id', ...adminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const enrollment = await enrollmentService.getById(req.params.id);
    res.status(200).json(enrollment);
  } catch (err) {
    next(err);
  }
});

// Immutability enforcement — 405 for mutating methods
const immutableHandler = (_req: Request, res: Response, _next: NextFunction): void => {
  res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Enrollment records are immutable' });
};

router.put('/:id', immutableHandler);
router.patch('/:id', immutableHandler);
router.delete('/:id', immutableHandler);

export default router;
