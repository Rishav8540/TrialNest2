import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api';

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('tn_token');
    if (!token) { setLoading(false); return; }
    api.get('/auth/me')
      .then(res => setCurrentUser(res.data.user))
      .catch(() => localStorage.removeItem('tn_token'))
      .finally(() => setLoading(false));
  }, []);

  async function signup(email, password, name, role) {
    const res = await api.post('/auth/register', { email, password, name, role });
    localStorage.setItem('tn_token', res.data.token);
    setCurrentUser(res.data.user);
    return res.data.user;
  }

  async function login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('tn_token', res.data.token);
    setCurrentUser(res.data.user);
    return res.data.user;
  }

  function logout() {
    localStorage.removeItem('tn_token');
    setCurrentUser(null);
  }

  async function updateUser(data) {
    const res = await api.put('/auth/payment', data);
    setCurrentUser(res.data.user);
    return res.data.user;
  }

  return (
    <AuthContext.Provider value={{ currentUser, userProfile: currentUser, signup, login, logout, updateUser, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
