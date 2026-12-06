import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

const CLAVE = 'auth';

function aplicarToken(token) {
  if (token) axios.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete axios.defaults.headers.common.Authorization;
}

function cargarSesion() {
  try {
    const s = JSON.parse(localStorage.getItem(CLAVE));
    if (s?.token) {
      aplicarToken(s.token);
      return s;
    }
  } catch {
    localStorage.removeItem(CLAVE);
  }
  return null;
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(cargarSesion);
  const authRef = useRef(auth);

  useEffect(() => {
    authRef.current = auth;
  }, [auth]);

  const guardar = useCallback((data) => {
    const sesion = {
      token: data.token,
      refreshToken: data.refreshToken,
      nombre: data.nombre,
      email: data.email,
      rol: data.rol,
    };
    localStorage.setItem(CLAVE, JSON.stringify(sesion));
    aplicarToken(sesion.token);
    authRef.current = sesion;
    setAuth(sesion);
    return sesion;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(CLAVE);
    localStorage.removeItem('carrito');
    aplicarToken(null);
    authRef.current = null;
    setAuth(null);
  }, []);

  useEffect(() => {
    let renovando = null;
    const id = axios.interceptors.response.use(
      (r) => r,
      async (error) => {
        const original = error.config;
        const sesion = authRef.current;
        const esAuth = original?.url?.includes('/api/v1/auth/');
        if (error.response?.status !== 401 || !original || original._reintento || esAuth || !sesion?.refreshToken) {
          return Promise.reject(error);
        }
        original._reintento = true;
        try {
          renovando = renovando || axios.post('/api/v1/auth/refresh', { refreshToken: sesion.refreshToken });
          const { data } = await renovando;
          const nueva = guardar(data);
          original.headers.Authorization = `Bearer ${nueva.token}`;
          return axios(original);
        } catch (e) {
          logout();
          return Promise.reject(e);
        } finally {
          renovando = null;
        }
      }
    );
    return () => axios.interceptors.response.eject(id);
  }, [guardar, logout]);

  useEffect(() => {
    if (!authRef.current?.token) return undefined;
    let activo = true;
    axios.get('/api/v1/auth/me')
      .then((respuesta) => {
        const data = respuesta?.data;
        const actual = authRef.current;
        if (!activo || !data || !actual) return;
        if (actual.rol !== data.rol || actual.nombre !== data.nombreCompleto) {
          const sesion = { ...actual, rol: data.rol, nombre: data.nombreCompleto, email: data.email };
          localStorage.setItem(CLAVE, JSON.stringify(sesion));
          authRef.current = sesion;
          setAuth(sesion);
        }
      })
      .catch((err) => {
        if (activo && err?.response?.status === 401) logout();
      });
    return () => { activo = false; };
  }, [logout]);

  const login = async (email, password) => {
    const { data } = await axios.post('/api/v1/auth/login', { email, password });
    return guardar(data);
  };

  const registrar = async (datos) => {
    const { data } = await axios.post('/api/v1/auth/register', datos);
    return guardar(data);
  };

  return (
    <AuthContext.Provider value={{ auth, login, registrar, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
