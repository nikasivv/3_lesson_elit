import { HttpError } from './errors.js';
import { parseObject } from './validation.js';

export type LoginInput = { email: string; password: string };

export function parsePassword(value: unknown): string {
  if (
    typeof value !== 'string' ||
    Buffer.byteLength(value, 'utf8') < 12 ||
    Buffer.byteLength(value, 'utf8') > 72
  ) {
    throw new HttpError(400, 'Пароль должен занимать от 12 до 72 байт UTF-8.');
  }
  return value;
}

export function parseLogin(value: unknown): LoginInput {
  const body = parseObject(value);
  if (typeof body.email !== 'string') throw new HttpError(400, 'Укажите email.');
  const email = body.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'Проверьте адрес электронной почты.');
  }
  return { email, password: parsePassword(body.password) };
}
