import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { useAuth } from './context/AuthContext.jsx';
import AdminPage from './pages/AdminPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import MyBookingsPage from './pages/MyBookingsPage.jsx';
import ResourcePage from './pages/ResourcePage.jsx';
import ResourcesPage from './pages/ResourcesPage.jsx';

export default function App() {
  const { user } = useAuth();

  if (!user) {
    return (
      <Routes>
        <Route path="/register" element={<AuthPage key="register" mode="register" />} />
        <Route path="*" element={<AuthPage key="login" mode="login" />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<ResourcesPage />} />
        <Route path="/resources/:id" element={<ResourcePage />} />
        <Route path="/bookings" element={<MyBookingsPage />} />
        {/* Hiding the page is only convenience: the API checks the role too. */}
        {user.role === 'admin' && <Route path="/admin" element={<AdminPage />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
