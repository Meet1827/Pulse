import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading]         = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('pulse_token');
    if (!token) { setLoading(false); return; }
    api.get('/auth/me')
      .then(res => setCurrentUser(res.data))
      .catch(() => localStorage.removeItem('pulse_token'))
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('pulse_token', res.data.token);
    setCurrentUser(res.data.user);
    return res.data;
  };

  const register = async (username, email, password) => {
    const res = await api.post('/auth/register', { username, email, password });
    localStorage.setItem('pulse_token', res.data.token);
    setCurrentUser(res.data.user);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('pulse_token');
    setCurrentUser(null);
  };

  const updateProfile = async (data) => {
    const res = await api.put('/auth/profile', data);
    setCurrentUser(res.data);
    return res.data;
  };

  return (
    <AuthContext.Provider value={{ currentUser, loading, login, register, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
