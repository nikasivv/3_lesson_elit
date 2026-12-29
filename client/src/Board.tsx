import { useState, useEffect, useRef } from 'react';
import { LogOut, RefreshCw, ListChecks, Eye } from 'lucide-react';
import { ApiError, createTask, deleteTask, listTasks, updateTask } from './api';
import {
  type Task,
  type TaskFields,
  type TaskStatus,
  type LoginResponse,
  statuses,
} from './models';
import { TaskRow } from './TaskRow';
import { TaskForm } from './TaskForm';
import { Brand } from './Brand';

type BoardProps = { session: LoginResponse; onExit: (message?: string) => void };
type Filter = 'all' | TaskStatus;
const filters: Filter[] = ['all', 'todo', 'doing', 'done'];

export function Board({ session, onExit }: BoardProps) {
  const { user, accessToken: token } = session;
  const canEdit = user.role === 'admin';
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [formVersion, setFormVersion] = useState(0);
  const [filter, setFilter] = useState<Filter>('all');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const active = useRef(true);
  const editor = useRef<HTMLDivElement>(null);
  const selected = tasks.find((task) => task.id === selectedId) ?? null;
  const shown = filter === 'all' ? tasks : tasks.filter((task) => task.status === filter);

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      await action();
    } catch (reason) {
      if (!active.current) return;
      if (reason instanceof ApiError && reason.status === 401) {
        onExit('Сессия истекла. Войдите снова.');
      } else {
        setError(reason instanceof Error ? reason.message : 'Повторите запрос.');
      }
    } finally {
      if (active.current) setBusy(false);
    }
  }

  function refresh() {
    return run(async () => {
      const next = await listTasks(token);
      setTasks(next);
      setLoaded(true);
      if (selectedId !== null && !next.some((task) => task.id === selectedId))
        setSelectedId(null);
    });
  }

  // При выходе весь компонент доски размонтируется вместе со списком и формой.
  useEffect(() => {
    active.current = true;
    void refresh();
    return () => {
      active.current = false;
    };
  }, []);

  function save(fields: TaskFields) {
    return run(async () => {
      if (selectedId === null) {
        const created = await createTask(token, {
          title: fields.title,
          priority: fields.priority,
        });
        setTasks((old) => [...old, created]);
      } else {
        const changed = await updateTask(token, selectedId, fields);
        setTasks((old) => old.map((task) => (task.id === selectedId ? changed : task)));
      }
      setFilter('all');
      setSelectedId(null);
      setFormVersion((value) => value + 1);
    });
  }

  function edit(id: number) {
    setError('');
    setSelectedId(id);
    requestAnimationFrame(() => editor.current?.querySelector('textarea')?.focus());
  }
  function remove(id: number) {
    if (!window.confirm('Удалить задачу #' + id + '?')) return;
    void run(async () => {
      await deleteTask(token, id);
      setTasks((old) => old.filter((task) => task.id !== id));
      if (selectedId === id) setSelectedId(null);
    });
  }
  function emptyMessage(): [string, string] {
    if (!loaded)
      return busy
        ? ['Загружаем задачи…', '']
        : ['Список недоступен', 'Нажмите «Обновить», чтобы попробовать снова.'];
    if (tasks.length) return ['Нет задач с таким статусом', 'Выберите другой фильтр.'];
    return [
      'Задач пока нет',
      canEdit
        ? 'Добавьте первую задачу с помощью формы.'
        : 'Здесь появятся задачи, которые добавит администратор.',
    ];
  }
  const [emptyTitle, hint] = emptyMessage();

  return (
    <>
      <header>
        <div className="wrap bar">
          <Brand />
          <div className="account">
            <span className="avatar">{user.email.slice(0, 1).toUpperCase()}</span>
            <div>
              <strong>{user.email}</strong>
              <small>{user.role}</small>
            </div>
            <button className="logout" onClick={() => onExit()} aria-label="Выйти">
              <LogOut />
              <span>Выйти</span>
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="heading">
          <div>
            <h1>Общая доска</h1>
            {!canEdit && (
              <span className="readonly">
                <Eye />
                Только просмотр
              </span>
            )}
          </div>
          <button className="refresh" disabled={busy} onClick={refresh}>
            <RefreshCw className={busy ? 'spin' : ''} />
            {busy ? 'Загрузка…' : 'Обновить'}
          </button>
        </div>
        {error && <div role="alert">{error}</div>}
        <div className={canEdit ? 'workspace' : 'reader'}>
          <section className="panel list" aria-label="Задачи" aria-busy={busy}>
            <div className="filters">
              {filters.map((key) => (
                <button
                  key={key}
                  aria-pressed={filter === key}
                  onClick={() => setFilter(key)}
                >
                  {key === 'all' ? 'Все' : statuses[key]}
                  <span>
                    {key === 'all'
                      ? tasks.length
                      : tasks.filter((task) => task.status === key).length}
                  </span>
                </button>
              ))}
            </div>
            <fieldset disabled={busy}>
              {shown.length > 0 ? (
                <>
                  <div className="row labels">
                    <span>ID</span>
                    <span>Задача</span>
                    <span>Статус</span>
                    <span>Приоритет</span>
                  </div>
                  {shown.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      canEdit={canEdit}
                      onEdit={edit}
                      onDelete={remove}
                    />
                  ))}
                </>
              ) : (
                <div className="empty">
                  <ListChecks />
                  <h2>{emptyTitle}</h2>
                  <p>{hint}</p>
                </div>
              )}
            </fieldset>
          </section>
          {canEdit && (
            <div ref={editor}>
              <TaskForm
                key={selectedId ?? 'new-' + formVersion}
                initialTask={selected}
                busy={busy || !loaded}
                onSubmit={save}
                onCancel={() => {
                  setSelectedId(null);
                  setError('');
                }}
              />
            </div>
          )}
        </div>
      </main>
    </>
  );
}
