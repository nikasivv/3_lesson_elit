export type Role = 'user' | 'admin';
export type TaskStatus = 'todo' | 'doing' | 'done';
export type Priority = 'low' | 'normal' | 'high';
export type Task = { id: number; title: string; status: TaskStatus; priority: Priority };
export type TaskFields = Pick<Task, 'title' | 'priority' | 'status'>;
export type TaskPatch = Partial<TaskFields>;
export type PublicUser = { id: number; email: string; role: Role };
export type LoginInput = { email: string; password: string };
export type LoginResponse = { accessToken: string; user: PublicUser };

export function isPriority(value: unknown): value is Priority {
  return value === 'low' || value === 'normal' || value === 'high';
}
export function isStatus(value: unknown): value is TaskStatus {
  return value === 'todo' || value === 'doing' || value === 'done';
}
export const statuses: Record<TaskStatus, string> = {
  todo: 'К выполнению',
  doing: 'В работе',
  done: 'Готово',
};
export const priorities: Record<Priority, string> = {
  low: 'Низкий',
  normal: 'Обычный',
  high: 'Высокий',
};
