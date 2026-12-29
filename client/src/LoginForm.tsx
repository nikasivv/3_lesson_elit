import { useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, Mail, LockKeyhole } from 'lucide-react';
import { login } from './api';
import type { LoginResponse } from './models';

type LoginFormProps = { onSuccess: (result: LoginResponse) => void };
export function LoginForm({ onSuccess }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      onSuccess(await login({ email, password }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось войти.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="login-form" onSubmit={submit}>
      <h1>Вход в трекер</h1>
      <p>Войдите, чтобы открыть общую доску задач.</p>
      <label htmlFor="email">Email</label>
      <div className="field">
        <Mail />
        <input
          id="email"
          name="email"
          type="email"
          placeholder="name@example.test"
          autoComplete="username"
          required
          disabled={busy}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>
      <label htmlFor="password">Пароль</label>
      <div className="field">
        <LockKeyhole />
        <input
          id="password"
          name="password"
          type={visible ? 'text' : 'password'}
          placeholder="Введите пароль"
          autoComplete="current-password"
          required
          disabled={busy}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <button
          className="icon"
          aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
          type="button"
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </button>
      </div>
      {error && <div role="alert">{error}</div>}
      <button className="primary" disabled={busy}>
        {busy ? 'Входим…' : 'Войти'} <ArrowRight />
      </button>
    </form>
  );
}
