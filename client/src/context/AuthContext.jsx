import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api.js';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error

  async function restoreSession() {
    setStatus('loading');
    try {
      setUser((await api('/auth/me')).user);
      setStatus('ready');
    } catch (error) {
      setUser(null);
      // 401 only means "not logged in". Anything else is a real problem.
      setStatus(error.status === 401 ? 'ready' : 'error');
    }
  }

  useEffect(() => {
    const expire = () => setUser(null);
    window.addEventListener('session-expired', expire);
    restoreSession();
    return () => window.removeEventListener('session-expired', expire);
  }, []);

  const login = async (form) =>
    setUser((await api('/auth/login', { method: 'POST', body: form })).user);
  const register = async (form) =>
    setUser((await api('/auth/register', { method: 'POST', body: form })).user);
  const logout = async () => {
    await api('/auth/logout', { method: 'POST' });
    setUser(null);
  };

  if (status === 'loading') return <p className="centered">Loading…</p>;
  if (status === 'error') {
    return (
      <div className="centered">
        <p>The server is not responding yet.</p>
        <button onClick={restoreSession}>Try again</button>
      </div>
    );
  }
  return <AuthContext value={{ user, login, register, logout }}>{children}</AuthContext>;
}
