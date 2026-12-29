import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { db } from './db.js';
import { parsePassword } from './credentials.js';
import type { Role } from './generated/prisma/client.js';

try {
  const accounts: { email: string; role: Role; passwordHash: string }[] = [];
  for (const [email, role, password] of [
    ['student@example.test', 'user', process.env.STUDENT_PASSWORD],
    ['admin@example.test', 'admin', process.env.ADMIN_PASSWORD],
  ] as const) {
    accounts.push({
      email,
      role,
      passwordHash: await bcrypt.hash(parsePassword(password), 12),
    });
  }
  await db.$transaction(
    accounts.map(({ email, role, passwordHash }) =>
      db.user.upsert({
        where: { email },
        create: { email, role, passwordHash },
        update: { role, passwordHash },
      }),
    ),
  );
  console.log('Учебные пользователи созданы или обновлены.');
} finally {
  await db.$disconnect();
}
