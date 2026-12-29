import jwt from 'jsonwebtoken';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { closeSync, openSync, mkdtempSync, rmSync } from 'node:fs';
import { once } from 'node:events';

test('HTTP API на отдельной SQLite', async (t) => {
  const dir = mkdtempSync('./test-db-');
  const file = dir + '/test.db';
  process.env.DATABASE_URL = 'file:' + file;
  closeSync(openSync(file, 'a'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  execFileSync(process.execPath, [
    'node_modules/prisma/build/index.js',
    'migrate',
    'deploy',
  ]);
  const secret = randomBytes(32).toString('hex');
  process.env.JWT_SECRET = secret;
  const student = {
    email: 'student@example.test',
    password: randomBytes(16).toString('hex') + ' ',
  };
  const admin = {
    email: 'admin@example.test',
    password: randomBytes(16).toString('hex'),
  };
  process.env.STUDENT_PASSWORD = student.password;
  process.env.ADMIN_PASSWORD = admin.password;
  const seed = () => execFileSync(process.execPath, ['dist/seed.js']);
  seed();
  let token;
  const { app } = await import('../dist/app.js');
  const { db } = await import('../dist/db.js');
  let server;
  let base;
  async function start() {
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    base = 'http://127.0.0.1:' + server.address().port;
  }
  async function stop() {
    if (server?.listening) {
      server.close();
      await once(server, 'close');
    }
    await db.$disconnect();
  }
  // Закрываем соединения до удаления временной папки.
  await start();
  try {
    async function request(method, path, status, body, type = 'application/json') {
      const headers = {};
      if (body !== undefined && type) headers['Content-Type'] = type;
      if (token) headers.Authorization = 'Bearer ' + token;
      const result = await fetch(base + path, {
        method,
        headers,
        body: typeof body === 'string' ? body : JSON.stringify(body),
      });
      const raw = await result.text();
      assert.equal(
        result.status,
        status,
        method + ' ' + path + ' → ' + raw.slice(0, 100),
      );
      if (status === 204) return assert.equal(raw, '');
      const data = JSON.parse(raw);
      if (status >= 400) {
        assert.deepEqual(Object.keys(data), ['error']);
        assert.ok(typeof data.error === 'string' && data.error.length > 0);
      }
      if (status === 201)
        assert.equal(result.headers.get('location'), '/api/tasks/' + data.id);
      return data;
    }
    const tasks = '/api/tasks';
    const list = () => request('GET', tasks, 200);
    assert.deepEqual(await request('GET', '/health', 200), {
      status: 'ok',
      service: 'tasks-api',
    });
    await request('GET', '/missing', 404);
    const login = (input, status = 200) =>
      request('POST', '/api/auth/login', status, input);
    const me = () => request('GET', '/api/me', 200);
    for (const [method, suffix] of [
      ['GET', ''],
      ['GET', '/1'],
      ['POST', ''],
      ['PATCH', '/abc'],
      ['DELETE', '/1'],
    ]) {
      await request(
        method,
        tasks + suffix,
        401,
        ['POST', 'PATCH'].includes(method) ? {} : undefined,
      );
    }
    await request('GET', '/api/me', 401);
    const error = await login({ ...student, password: student.password.trim() }, 401);
    assert.deepEqual(
      await login({ ...student, email: 'nobody@example.test' }, 401),
      error,
    );
    for (const password of ['short', 'я'.repeat(37), null])
      await login({ ...student, password }, 400);
    const reader = await login({
      ...student,
      email: ' STUDENT@EXAMPLE.TEST ',
      role: 'admin',
    });
    const writer = await login(admin);
    for (const [session, email, role] of [
      [reader, student.email, 'user'],
      [writer, admin.email, 'admin'],
    ]) {
      token = session.accessToken;
      assert.deepEqual(Object.keys(session).sort(), ['accessToken', 'user']);
      assert.deepEqual(session.user, { id: session.user.id, email, role });
      assert.deepEqual(await me(), session.user);
      const claims = jwt.verify(token, secret, {
        algorithms: ['HS256'],
        issuer: 'tasks-api',
        audience: 'tasks-board',
      });
      assert.equal(claims.sub, String(session.user.id));
      assert.equal(claims.role, role);
      assert.equal(claims.exp - claims.iat, 900);
    }
    const valid = {
      sub: String(reader.user.id),
      role: 'user',
      iss: 'tasks-api',
      aud: 'tasks-board',
    };
    const shortToken = jwt.sign(valid, secret, { expiresIn: '1s' });
    await new Promise((resolve) => setTimeout(resolve, 1100));
    for (token of [
      reader.accessToken + 'x',
      shortToken,
      jwt.sign(valid, secret),
      ...[{ sub: '01' }, { role: 'other' }, { iss: 'wrong' }, { aud: 'wrong' }].map(
        (fields) => jwt.sign({ ...valid, ...fields }, secret, { expiresIn: '15m' }),
      ),
    ]) {
      await request('GET', tasks, 401);
    }
    token = writer.accessToken;
    assert.deepEqual(await list(), []);
    const first = await request('POST', tasks, 201, {
      title: '  Разобрать union  ',
      id: 99,
      status: 'done',
    });
    assert.deepEqual(first, {
      id: 1,
      title: 'Разобрать union',
      status: 'todo',
      priority: 'normal',
    });
    const second = await request('POST', tasks, 201, {
      title: first.title,
      priority: 'high',
    });
    assert.deepEqual(second, { ...first, id: 2, priority: 'high' });
    const path = tasks + '/' + second.id;
    token = reader.accessToken;
    assert.deepEqual(await list(), [first, second]);
    assert.deepEqual(await request('GET', path, 200), second);
    await request('POST', tasks, 403, { title: 'Новая' });
    await request('PATCH', path, 403, { status: 'done' });
    await request('PATCH', tasks + '/abc', 403, {});
    await request('DELETE', path, 403);
    token = writer.accessToken;
    assert.deepEqual(await list(), [first, second]);
    for (const title of [null, 42, '   ', 'x'.repeat(81)]) {
      await request('POST', tasks, 400, { title });
    }
    for (const priority of [null, 3, ' HIGH ', 'urgent']) {
      await request('POST', tasks, 400, { title: 'A', priority });
      await request('PATCH', path, 400, { title: 'B', priority });
    }
    for (const id of ['abc', '0', '01', '-1', '1.2', '1e1', '9007199254740992']) {
      await request('GET', tasks + '/' + id, 400);
    }
    for (const method of ['GET', 'PATCH', 'DELETE']) {
      await request(
        method,
        tasks + '/999',
        404,
        method === 'PATCH' ? { status: 'done' } : undefined,
      );
    }
    await request('GET', tasks + '/9007199254740991', 404);
    for (const patch of [
      {},
      { id: 1 },
      { other: 'x' },
      [],
      null,
      { title: 'B', status: 'unknown' },
    ]) {
      await request('PATCH', path, 400, patch);
    }
    for (const method of ['POST', 'PATCH']) {
      const target = method === 'POST' ? tasks : path;
      await request(method, target, 400, '{');
      await request(method, target, 415, '{}', 'text/plain');
      await request(method, target, 415, '{}', null);
      await request(method, target, 413, { title: 'x'.repeat(10241) });
    }
    assert.deepEqual(await list(), [first, second]);
    assert.deepEqual(await request('GET', path, 200), second);
    const changed = { ...second, title: 'Проверить API', status: 'doing' };
    const patch = { title: ' Проверить API ', status: 'doing', id: 1 };
    assert.deepEqual(await request('PATCH', path, 200, patch), changed);
    assert.deepEqual(await request('PATCH', path, 200, patch), changed);
    assert.deepEqual(await list(), [first, changed]);
    const last = await request('POST', tasks, 201, { title: '😀'.repeat(40) });
    assert.equal(last.title.length, 80);
    await request('DELETE', tasks + '/' + last.id, 204);
    await request('DELETE', tasks + '/' + last.id, 404);
    await stop();
    seed();
    const users = await db.user.findMany();
    assert.equal(users.length, 2);
    for (const user of users) assert.equal(bcrypt.getRounds(user.passwordHash), 12);
    token = reader.accessToken;
    await start();
    assert.deepEqual(await list(), [first, changed]);
  } finally {
    await stop();
  }
});
