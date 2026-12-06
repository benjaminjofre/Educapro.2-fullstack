import axios, { AxiosError } from 'axios';
import { vi } from 'vitest';

// Adaptador original de axios, para restaurarlo al terminar cada prueba
const adaptadorOriginal = axios.defaults.adapter;

// Respuesta HTTP con un código distinto de 200 (ej: 401, 409)
export const respuesta = (status, data) => ({ __status: status, data });

/**
 * Reemplaza el adaptador HTTP de axios por uno falso que responde según un mapa
 * "MÉTODO /ruta" -> datos | función(config) | respuesta(status, datos).
 * Al pasar por el adaptador (y no por vi.spyOn) también se ejecutan los
 * interceptores reales del AuthContext. Devuelve la lista de llamadas hechas.
 */
export function mockApi(rutas = {}) {
  const llamadas = [];
  axios.defaults.adapter = vi.fn(async (config) => {
    const metodo = config.method.toUpperCase();
    const clave = `${metodo} ${config.url}`;
    const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
    llamadas.push({ metodo, url: config.url, body, params: config.params, headers: config.headers });

    let r = rutas[clave];
    if (typeof r === 'function') r = r(config, body);
    if (r === undefined) r = respuesta(404, { status: 404, message: `Sin mock para ${clave}` });

    const status = r?.__status ?? 200;
    const data = r?.__status ? r.data : r;
    const res = { data, status, statusText: String(status), headers: {}, config };
    if (status >= 400) {
      throw new AxiosError(`HTTP ${status}`, 'ERR_BAD_REQUEST', config, null, res);
    }
    return res;
  });
  return llamadas;
}

export function restaurarApi() {
  axios.defaults.adapter = adaptadorOriginal;
  delete axios.defaults.headers.common.Authorization;
}

// Guarda una sesión en localStorage tal como la deja el login real
export function sesion(rol, extra = {}) {
  localStorage.setItem('auth', JSON.stringify({
    token: `token-${rol}`, refreshToken: `refresh-${rol}`, nombre: `Usuario ${rol}`,
    email: `${rol.toLowerCase()}@educapro.cl`, rol, ...extra,
  }));
}
