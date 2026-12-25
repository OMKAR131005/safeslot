import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Message from './Message.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  const [error, setError] = useState('');

  return (
    <>
      <header className="topbar">
        <NavLink to="/" className="brand">
          SlotSafe
        </NavLink>
        <nav>
          <NavLink to="/" end>
            Book
          </NavLink>
          <NavLink to="/bookings">My bookings</NavLink>
          {user.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <div className="account">
          <span>{user.name}</span>
          <button className="quiet" onClick={() => logout().catch((e) => setError(e.message))}>
            Log out
          </button>
        </div>
      </header>
      <main>
        <Message type="error">{error}</Message>
        <Outlet />
      </main>
    </>
  );
}
