// Уникальные локальные значения. Существующий .env никогда не перезаписываем.
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync, closeSync, openSync, existsSync } from 'node:fs';

if (!existsSync('.env')) {
  const template = readFileSync('.env.example', 'utf8');
  const config = template
    .replace('JWT_SECRET=', 'JWT_SECRET=' + randomBytes(32).toString('hex'))
    .replace(
      'STUDENT_PASSWORD=',
      'STUDENT_PASSWORD=' + randomBytes(15).toString('base64url'),
    )
    .replace(
      'ADMIN_PASSWORD=',
      'ADMIN_PASSWORD=' + randomBytes(15).toString('base64url'),
    );
  writeFileSync('.env', config, { flag: 'wx', mode: 0o600 });
  console.log('Локальные пароли созданы в server/.env');
} else {
  console.log('Используется существующий .env');
}
closeSync(openSync('dev.db', 'a'));
