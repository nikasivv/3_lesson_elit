import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/manrope/index.css';
import './style.css';
import { Board } from './Board';
import { LoginForm } from './LoginForm';
import { Brand } from './Brand';
import type { LoginResponse } from './models';
import cover from './cover.svg';

function App() {
  const [session, setSession] = useState<LoginResponse | null>(null);
  const [notice, setNotice] = useState('');
  function logout(message = '') {
    setSession(null);
    setNotice(message);
  }
  if (session) return <Board session={session} onExit={logout} />;
  return (
    <main className="welcome">
      <div className="login-card">
        <div className="art">
          <Brand />
          <img src={cover} alt="" />
        </div>
        <div className="form-side">
          {notice && <div role="alert">{notice}</div>}
          <LoginForm onSuccess={setSession} />
        </div>
      </div>
    </main>
  );
}

const root = document.getElementById('root');
if (!root) throw new Error('Не найден контейнер приложения.');
createRoot(root).render(<App />);
