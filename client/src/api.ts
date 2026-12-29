import {
  isPriority,
  isStatus,
  type Task,
  type Priority,
  type TaskPatch,
  type LoginInput,
  type LoginResponse,
  type PublicUser,
} from './models';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
function invalid(): never {
  throw new Error('Сервер вернул неожиданные данные. Повторите запрос.');
}
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function id(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) invalid();
  return value;
}
function parseUser(value: unknown): PublicUser {
  if (
    !record(value) ||
    typeof value.email !== 'string' ||
    !value.email.includes('@') ||
    (value.role !== 'user' && value.role !== 'admin')
  )
    invalid();
  return { id: id(value.id), email: value.email, role: value.role };
}
function parseTask(value: unknown): Task {
  if (
    !record(value) ||
    typeof value.title !== 'string' ||
    !value.title.trim() ||
    value.title.length > 80 ||
    value.title !== value.title.trim() ||
    !isStatus(value.status) ||
    !isPriority(value.priority)
  )
    invalid();
  return {
    id: id(value.id),
    title: value.title,
    status: value.status,
    priority: value.priority,
  };
}

async function request(
  path: string,
  method: string,
  token?: string,
  body?: unknown,
): Promise<unknown> {
  const headers = new Headers();
  const options: RequestInit = { method, headers, signal: AbortSignal.timeout(15000) };
  if (token) headers.set('Authorization', 'Bearer ' + token);
  if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
    options.body = JSON.stringify(body);
  }
  let response: Response;
  try {
    response = await fetch('/api' + path, options);
  } catch {
    throw new Error('Нет связи с сервером. Проверьте подключение и повторите запрос.');
  }
  if (response.status === 204) return undefined;
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      record(data) && typeof data.error === 'string'
        ? data.error
        : 'Сервер недоступен. Повторите запрос.';
    throw new ApiError(response.status, message);
  }
  return data;
}

export async function login(input: LoginInput): Promise<LoginResponse> {
  const data = await request('/auth/login', 'POST', undefined, input);
  if (!record(data) || typeof data.accessToken !== 'string' || !data.accessToken)
    invalid();
  return { accessToken: data.accessToken, user: parseUser(data.user) };
}
export async function getMe(token: string): Promise<PublicUser> {
  return parseUser(await request('/me', 'GET', token));
}
export async function listTasks(token: string): Promise<Task[]> {
  const data = await request('/tasks', 'GET', token);
  if (!Array.isArray(data)) invalid();
  return data.map(parseTask);
}
export async function createTask(
  token: string,
  input: { title: string; priority?: Priority },
): Promise<Task> {
  return parseTask(await request('/tasks', 'POST', token, input));
}
export async function updateTask(
  token: string,
  taskId: number,
  patch: TaskPatch,
): Promise<Task> {
  return parseTask(await request('/tasks/' + taskId, 'PATCH', token, patch));
}
export async function deleteTask(token: string, taskId: number): Promise<void> {
  if ((await request('/tasks/' + taskId, 'DELETE', token)) !== undefined) invalid();
}
