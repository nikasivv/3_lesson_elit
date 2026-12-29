import 'dotenv/config';
import jwt from 'jsonwebtoken';
import type { User } from './generated/prisma/client.js';
import { HttpError } from './errors.js';

export type PublicUser = Pick<User, 'id' | 'email' | 'role'>;
export type AuthUser = Pick<PublicUser, 'id' | 'role'>;

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('В .env нужен случайный JWT_SECRET длиной от 32 байт.');
  }
  return secret;
}
const secret = getSecret();
const issuer = 'tasks-api';
const audience = 'tasks-board';

export function issueAccessToken(user: PublicUser): string {
  return jwt.sign({ role: user.role }, secret, {
    algorithm: 'HS256',
    subject: String(user.id),
    issuer,
    audience,
    expiresIn: '15m',
  });
}

export function readAccessToken(token: string): AuthUser {
  const invalid = new HttpError(401, 'Сессия истекла или токен недействителен.');
  let claims: unknown;
  try {
    claims = jwt.verify(token, secret, { algorithms: ['HS256'], issuer, audience });
  } catch {
    throw invalid;
  }
  if (
    typeof claims !== 'object' ||
    claims === null ||
    !('sub' in claims) ||
    typeof claims.sub !== 'string' ||
    !/^[1-9][0-9]*$/.test(claims.sub) ||
    !Number.isSafeInteger(Number(claims.sub)) ||
    !('role' in claims) ||
    (claims.role !== 'admin' && claims.role !== 'user') ||
    !('exp' in claims) ||
    typeof claims.exp !== 'number' ||
    !Number.isSafeInteger(claims.exp) ||
    !('iss' in claims) ||
    claims.iss !== issuer ||
    !('aud' in claims) ||
    claims.aud !== audience
  ) {
    throw invalid;
  }
  return { id: Number(claims.sub), role: claims.role };
}
