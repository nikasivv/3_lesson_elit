// Только интерфейс урока 3, порт 5173: node start-client.mjs
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, 'client');
if (!existsSync(join(root, 'node_modules/.package-lock.json'))) {
  try {
    execSync('npm ci --no-audit --no-fund', { cwd: root, stdio: 'inherit' });
  } catch {
    console.error('\nНе установлены зависимости клиента.');
    process.exit(1);
  }
}

const { createServer } = await import('./client/node_modules/vite/dist/node/index.js');
const vite = await createServer({ root, clearScreen: false });
try {
  await vite.listen();
} catch (error) {
  console.error('Интерфейс не запустился: ' + error.message);
  process.exit(1);
}
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => vite.close());
console.log('Доска задач: http://127.0.0.1:5173\nОстановка: Ctrl+C\n');
