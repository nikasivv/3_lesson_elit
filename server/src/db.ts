import 'dotenv/config';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from './generated/prisma/client.js';

const url = process.env.DATABASE_URL;
if (!url?.startsWith('file:')) {
  throw new Error('Укажите DATABASE_URL=file:./dev.db в .env');
}
export const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) });
