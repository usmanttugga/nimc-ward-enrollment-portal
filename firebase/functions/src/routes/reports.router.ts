import { Router, Request, Response, NextFunction } from 'express';
import { reportService } from '../services/report.service';
import { authenticate } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';
import { EnrollmentFilters } from '../types';

const router = Router();

const adminOnly = [authenticate, requireRole('ADMIN')];

// GET /reports/td-summary
router.get('/td-summary', ...adminOnly, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await reportService.getTdSummary();
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

// GET /reports/breakdown?level=state&parentField=td&parentValue=TD1
router.get('/breakdown', ...adminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const level = req.query.level as 'state' | 'lga' | 'ward';
    const parentField = req.query.parentField as string;
    const parentValue = req.query.parentValue as string;
    const data = await reportService.getBreakdown(level, parentField, parentValue);
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

// GET /reports/export/td-summary — must come before /export to avoid route shadowing
router.get('/export/td-summary', ...adminOnly, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await reportService.exportTdSummary(res);
  } catch (err) {
    next(err);
  }
});

// GET /reports/export?td=...&state=...&lga=...&ward=...&fepName=...&dateFrom=...&dateTo=...
router.get('/export', ...adminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters: EnrollmentFilters = {
      td: req.query.td as string | undefined,
      state: req.query.state as string | undefined,
      lga: req.query.lga as string | undefined,
      ward: req.query.ward as string | undefined,
      fepName: req.query.fepName as string | undefined,
      dateFrom: req.query.dateFrom as string | undefined,
      dateTo: req.query.dateTo as string | undefined,
    };
    await reportService.exportFiltered(filters, res);
  } catch (err) {
    next(err);
  }
});

export default router;
