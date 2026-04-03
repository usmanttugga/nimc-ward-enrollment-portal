import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { AppError } from './lib/errors';
import authRouter from './routes/auth.router';
import usersRouter from './routes/users.router';
import enrollmentsRouter from './routes/enrollments.router';
import reportsRouter from './routes/reports.router';

const app = express();

// Allow requests from GitHub Pages and local dev
const allowedOrigins = [
  'http://localhost:5173',
  /^https:\/\/[\w-]+\.github\.io$/,
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true); // allow non-browser requests (curl, Postman)
      const allowed =
        allowedOrigins.some((o) =>
          typeof o === 'string' ? o === origin : o.test(origin),
        ) || (process.env.CORS_ORIGIN && origin === process.env.CORS_ORIGIN);
      callback(null, !!allowed);
    },
    credentials: true,
  }),
);

app.use(cookieParser());
app.use(express.json());

// Routes
app.use('/auth', authRouter);
app.use('/users', usersRouter);
app.use('/enrollments', enrollmentsRouter);
app.use('/reports', reportsRouter);

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'NOT_FOUND', message: 'Route not found' });
});

// Global error handler
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const isProd = process.env.NODE_ENV === 'production';

  if (err instanceof AppError) {
    const body: Record<string, unknown> = { error: err.code, message: err.message };
    if (!isProd) body.stack = err.stack;
    return res.status(err.statusCode).json(body);
  }

  if (!isProd && err instanceof Error) {
    console.error(err);
    return res.status(500).json({ error: 'INTERNAL_ERROR', message: err.message, stack: err.stack });
  }

  console.error(err);
  return res.status(500).json({ error: 'INTERNAL_ERROR', message: 'An unexpected error occurred' });
});

export default app;
