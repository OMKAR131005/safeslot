import { useState } from 'react';
import { Link } from 'react-router-dom';
import Message from '../components/Message.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setError('');
    setIsSaving(true);
    try {
      // On success the user is set and App swaps this page out.
      await (isRegister ? register(form) : login(form));
    } catch (err) {
      setError(err.message);
      setIsSaving(false);
    }
  }

  return (
    <main className="auth">
      <h1>SlotSafe</h1>
      <p className="muted">Book shared rooms and equipment, one hour at a time.</p>
      <form className="panel stack" onSubmit={submit}>
        <h2>{isRegister ? 'Create an account' : 'Log in'}</h2>
        {isRegister && (
          <label>
            Name
            <input name="name" value={form.name} onChange={update} required minLength={2} maxLength={60} autoComplete="name" />
          </label>
        )}
        <label>
          Email
          <input name="email" type="email" value={form.email} onChange={update} required autoComplete="email" />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={update}
            required
            minLength={isRegister ? 8 : undefined}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
          />
        </label>
        <Message type="error">{error}</Message>
        <button disabled={isSaving}>{isRegister ? 'Create account' : 'Log in'}</button>
      </form>
      <p>
        {isRegister ? (
          <Link to="/login">I already have an account</Link>
        ) : (
          <Link to="/register">Create an account</Link>
        )}
      </p>
    </main>
  );
}
