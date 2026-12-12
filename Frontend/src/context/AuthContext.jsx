import React, { createContext, useContext, useMemo, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('itHelpdeskUser')); } catch { return null; }
  });

  const login = async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    localStorage.setItem('itHelpdeskToken', data.token);
    localStorage.setItem('itHelpdeskUser', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try { await api.post('/auth/logout'); } catch {}
    localStorage.removeItem('itHelpdeskToken');
    localStorage.removeItem('itHelpdeskUser');
    setUser(null);
  };

  const value = useMemo(() => ({ user, login, logout, setUser }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
