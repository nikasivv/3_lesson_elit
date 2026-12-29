// Только API урока 3, порт 3001: node start-server.mjs
import { execSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

// API читает .env и dev.db из своей папки.
process.chdir(join(import.meta.dirname, 'server'));
function run(command) {
  try {
    execSync(command, { stdio: 'inherit' });
  } catch {
    console.error('\nНе выполнена команда: ' + command);
    process.exit(1);
  }
}

if (!existsSync('node_modules/.package-lock.json')) run('npm ci --no-audit --no-fund');
run('node scripts/setup.mjs'); // .env с паролями и пустая dev.db, если их ещё нет.
run('npx prisma migrate deploy');
run('npx prisma generate');
run('npm run build');
run('npm run seed');

const { server } = await import('./server/dist/server.js');
if (!server.listening) await once(server, 'listening');
console.log(`
Вход на доску:
  admin  admin@example.test    ${process.env.ADMIN_PASSWORD}
  user   student@example.test  ${process.env.STUDENT_PASSWORD}
`);
