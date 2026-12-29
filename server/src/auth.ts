import { randomBytes } from 'node:crypto';
import type { RequestHandler } from 'express';
import bcrypt from 'bcryptjs';
import { db } from './db.js';
import { parseLogin } from './credentials.js';
import { HttpError } from './errors.js';
import {
  issueAccessToken,
  readAccessToken,
  type AuthUser,
  type PublicUser,
} from './tokens.js';

declare module 'express-serve-static-core' {
  interface Request {
    auth?: AuthUser;
  }
}

// Для незнакомого email также выполняем одно сравнение bcrypt.
const fallbackHash = bcrypt.hashSync(randomBytes(24).toString('hex'), 12);
type LoginResponse = { accessToken: string; user: PublicUser };

export const login: RequestHandler<object, LoginResponse, unknown> = async (req, res) => {
  const { email, password } = parseLogin(req.body);
  const account = await db.user.findUnique({ where: { email } });
  const matches = await bcrypt.compare(password, account?.passwordHash ?? fallbackHash);
  if (!account || !matches) throw new HttpError(401, 'Неверный email или пароль.');
  const user = { id: account.id, email: account.email, role: account.role };
  res.json({ accessToken: issueAccessToken(user), user });
};

export const authenticate: RequestHandler = (req, _res, next) => {
  const token = /^Bearer +([^\s]+)$/i.exec(req.get('Authorization') ?? '')?.[1];
  if (!token) throw new HttpError(401, 'Войдите в систему.');
  req.auth = readAccessToken(token);
  next();
};

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (!req.auth) throw new HttpError(401, 'Войдите в систему.');
  if (req.auth.role !== 'admin')
    throw new HttpError(403, 'Изменять задачи может только администратор.');
  next();
};

export const getMe: RequestHandler<object, PublicUser, unknown> = async (req, res) => {
  if (!req.auth) throw new HttpError(401, 'Войдите в систему.');
  const user = await db.user.findUnique({
    where: { id: req.auth.id },
    select: { id: true, email: true },
  });
  if (!user) throw new HttpError(401, 'Пользователь не найден.');
  res.json({ ...user, role: req.auth.role });
};
