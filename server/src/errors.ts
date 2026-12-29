import type { ErrorRequestHandler } from 'express';
import { Prisma } from './generated/prisma/client.js';

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function toHttpError(error: unknown): HttpError {
  if (error instanceof HttpError) return error;
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
    return new HttpError(404, 'Задача не найдена.');
  }
  if (error instanceof URIError) return new HttpError(400, 'Неверный адрес.');
  if (error instanceof Error && 'type' in error) {
    switch (error.type) {
      case 'entity.parse.failed':
      case 'request.size.invalid':
        return new HttpError(400, 'Некорректный JSON.');
      case 'entity.too.large':
        return new HttpError(413, 'Тело запроса больше 10 КБ.');
      case 'charset.unsupported':
      case 'encoding.unsupported':
        return new HttpError(415, 'Кодировка не поддерживается.');
    }
  }
  // Подробности остаются в журнале сервера, клиент их не получает.
  console.error(error);
  return new HttpError(500, 'Внутренняя ошибка сервера.');
}

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) return next(error);
  const problem = toHttpError(error);
  res.status(problem.status).json({ error: problem.message });
};
