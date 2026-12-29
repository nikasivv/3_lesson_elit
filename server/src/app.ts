import { login, authenticate, getMe } from './auth.js';
import express from 'express';
import { tasksRouter } from './tasks.js';
import { errorHandler, HttpError } from './errors.js';

export const app = express();
app.disable('x-powered-by');
app.disable('etag');
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'tasks-api' });
});

app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (req.method === 'POST' || req.method === 'PATCH') {
    const mediaType = req.get('Content-Type')?.split(';')[0]?.trim().toLowerCase();
    if (mediaType !== 'application/json') {
      throw new HttpError(415, 'Используйте Content-Type: application/json.');
    }
  }
  next();
});
// Корректный JSON любого типа проходит к парсерам, которые проверят форму данных.
app.use(express.json({ limit: '10kb', strict: false }));
app.post('/api/auth/login', login);
app.get('/api/me', authenticate, getMe);
app.use('/api/tasks', tasksRouter);
app.use((_req, _res, next) => next(new HttpError(404, 'Маршрут не найден.')));
app.use(errorHandler);
