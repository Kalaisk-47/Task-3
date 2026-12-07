import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('campusbite_user')); } catch { return null; }
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('campusbite_token')) setLoading(false);
  }, []);

  function saveSession(data) {
    localStorage.setItem('campusbite_token', data.token);
    localStorage.setItem('campusbite_user', JSON.stringify(data.user));
    setUser(data.user);
  }

  async function login(payload) {
    setLoading(true);
    try { const data = await api('/auth/login', { method: 'POST', body: JSON.stringify(payload) }); saveSession(data); return data.user; }
    finally { setLoading(false); }
  }

  async function register(payload) {
    setLoading(true);
    try { const data = await api('/auth/register', { method: 'POST', body: JSON.stringify(payload) }); saveSession(data); return data.user; }
    finally { setLoading(false); }
  }

  async function registerWorker(payload) {
    setLoading(true);
    try { const data = await api('/auth/register-worker', { method: 'POST', body: JSON.stringify(payload) }); saveSession(data); return data.user; }
    finally { setLoading(false); }
  }

  function logout() {
    localStorage.removeItem('campusbite_token');
    localStorage.removeItem('campusbite_user');
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, login, register, registerWorker, logout, loading }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
