import type { Task, TaskStatus, Priority } from './generated/prisma/client.js';
import { HttpError } from './errors.js';

type TaskPatch = Partial<Pick<Task, 'title' | 'priority' | 'status'>>;

export function parseObject(value: unknown): Record<string, unknown> {
  if (!isObject(value)) throw new HttpError(400, 'Ожидается объект JSON.');
  return value;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseId(value: string): number {
  const id = Number(value);
  if (!/^[1-9][0-9]*$/.test(value) || !Number.isSafeInteger(id)) {
    throw new HttpError(400, 'Нужен положительный целый id без ведущих нулей.');
  }
  return id;
}

export function parseTitle(value: unknown): string {
  if (typeof value !== 'string')
    throw new HttpError(400, 'Заголовок должен быть строкой.');
  const trimmed = value.trim();
  if (trimmed.length < 1 || trimmed.length > 80) {
    throw new HttpError(400, 'Длина заголовка должна быть от 1 до 80 символов.');
  }
  return trimmed;
}

export function parsePriority(value: unknown): Priority {
  if (value === 'low' || value === 'normal' || value === 'high') return value;
  throw new HttpError(400, 'Неверное значение приоритета.');
}

export function parseStatus(value: unknown): TaskStatus {
  if (value === 'todo' || value === 'doing' || value === 'done') return value;
  throw new HttpError(400, 'Неверный статус задачи.');
}

export function parseCreate(value: unknown): Pick<Task, 'title' | 'priority'> {
  const body = parseObject(value);
  return {
    title: parseTitle(body.title),
    priority: Object.hasOwn(body, 'priority') ? parsePriority(body.priority) : 'normal',
  };
}

export function parsePatch(value: unknown): TaskPatch {
  const body = parseObject(value);
  // Сначала проверяем весь запрос. В БД попадут только разрешённые поля.
  const patch: TaskPatch = {};
  if (Object.hasOwn(body, 'title')) patch.title = parseTitle(body.title);
  if (Object.hasOwn(body, 'priority')) patch.priority = parsePriority(body.priority);
  if (Object.hasOwn(body, 'status')) patch.status = parseStatus(body.status);
  if (Object.keys(patch).length === 0) {
    throw new HttpError(400, 'Укажите title, priority или status.');
  }
  return patch;
}
