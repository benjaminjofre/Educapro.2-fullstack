import { createContext, useContext, useState } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

function cargarSesion() {
  try {
    const s = JSON.parse(localStorage.getItem('auth'));
    if (s?.token) axios.defaults.headers.common.Authorization = `Bearer ${s.token}`;
    return s;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(cargarSesion);

  const guardar = (data) => {
    localStorage.setItem('auth', JSON.stringify(data));
    axios.defaults.headers.common.Authorization = `Bearer ${data.token}`;
    setAuth(data);
  };

  const login = async (email, password) => {
    const { data } = await axios.post('/api/v1/auth/login', { email, password });
    guardar(data);
    return data;
  };

  const registrar = async (nombre, email, password) => {
    const { data } = await axios.post('/api/v1/auth/register', { nombre, email, password });
    guardar(data);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('auth');
    localStorage.removeItem('alumnoInscrito');
    delete axios.defaults.headers.common.Authorization;
    setAuth(null);
  };

  return (
    <AuthContext.Provider value={{ auth, login, registrar, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);