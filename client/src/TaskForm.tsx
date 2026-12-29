import { useState, type FormEvent } from 'react';
import { Plus, Check, X } from 'lucide-react';
import {
  type Task,
  type TaskFields,
  type Priority,
  type TaskStatus,
  isPriority,
  isStatus,
  statuses,
  priorities,
} from './models';

type TaskFormProps = {
  initialTask: Task | null;
  busy: boolean;
  onSubmit: (fields: TaskFields) => Promise<void>;
  onCancel: () => void;
};
export function TaskForm({ initialTask, busy, onSubmit, onCancel }: TaskFormProps) {
  const [title, setTitle] = useState(initialTask?.title ?? '');
  const [priority, setPriority] = useState<Priority>(initialTask?.priority ?? 'normal');
  const [status, setStatus] = useState<TaskStatus>(initialTask?.status ?? 'todo');
  const length = title.trim().length;
  const valid = length > 0 && length <= 80;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !valid) return;
    await onSubmit({ title, priority, status });
  }
  return (
    <form className="panel editor" onSubmit={submit}>
      <div className="form-head">
        <h2>{initialTask ? 'Задача #' + initialTask.id : 'Новая задача'}</h2>
        {initialTask && (
          <button
            className="icon"
            type="button"
            disabled={busy}
            onClick={onCancel}
            aria-label="Отменить редактирование"
          >
            <X />
          </button>
        )}
      </div>
      <label htmlFor="title">
        Название <span className={length > 80 ? 'over' : ''}>{length} / 80</span>
      </label>
      <textarea
        id="title"
        rows={3}
        placeholder="Что нужно сделать?"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        disabled={busy}
        required
      />
      {title.length > 0 && !valid && (
        <div role="alert">Введите от 1 до 80 символов без учёта пробелов по краям.</div>
      )}
      <label htmlFor="priority">Приоритет</label>
      <select
        id="priority"
        disabled={busy}
        value={priority}
        onChange={(event) => {
          const value = event.target.value;
          if (isPriority(value)) setPriority(value);
        }}
      >
        {Object.entries(priorities).map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
      {initialTask && (
        <>
          <label htmlFor="status">Статус</label>
          <select
            id="status"
            disabled={busy}
            value={status}
            onChange={(event) => {
              const value = event.target.value;
              if (isStatus(value)) setStatus(value);
            }}
          >
            {Object.entries(statuses).map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </>
      )}
      <button className="primary" disabled={busy || !valid}>
        {initialTask ? <Check /> : <Plus />}
        {initialTask ? 'Сохранить' : 'Добавить задачу'}
      </button>
      {initialTask && (
        <button className="cancel" type="button" disabled={busy} onClick={onCancel}>
          Отмена
        </button>
      )}
    </form>
  );
}
