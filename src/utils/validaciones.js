export const CORREO_PERMITIDO = /^[A-Za-z0-9._%+-]+@(duoc\.cl|profesor\.duoc\.cl|gmail\.com)$/i;

export const TELEFONO_CHILE = /^\+569\d{8}$/;

export const REGIONES = [
  'Arica y Parinacota',
  'Tarapacá',
  'Antofagasta',
  'Atacama',
  'Coquimbo',
  'Valparaíso',
  'Metropolitana de Santiago',
  "Libertador General Bernardo O'Higgins",
  'Maule',
  'Ñuble',
  'Biobío',
  'La Araucanía',
  'Los Ríos',
  'Los Lagos',
  'Aysén del General Carlos Ibáñez del Campo',
  'Magallanes y de la Antártica Chilena',
];

export function normalizarRun(run) {
  return (run || '').replace(/[.\-\s]/g, '').toUpperCase();
}

export function calcularDv(cuerpo) {
  let suma = 0;
  let factor = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const resto = 11 - (suma % 11);
  if (resto === 11) return '0';
  if (resto === 10) return 'K';
  return String(resto);
}

export function runValido(run) {
  const limpio = normalizarRun(run);
  if (!/^\d{6,8}[0-9K]$/.test(limpio)) return false;
  return calcularDv(limpio.slice(0, -1)) === limpio.slice(-1);
}

export function correoValido(email) {
  return CORREO_PERMITIDO.test((email || '').trim());
}

export function claveValida(clave) {
  const largo = (clave || '').length;
  return largo >= 4 && largo <= 10;
}

export function telefonoValido(telefono) {
  return TELEFONO_CHILE.test((telefono || '').replace(/\s/g, ''));
}

export function notaValida(nota) {
  const n = Number(nota);
  return nota !== '' && !Number.isNaN(n) && n >= 1 && n <= 7;
}

export function clp(valor) {
  return `$${Number(valor || 0).toLocaleString('es-CL')}`;
}

export function porcentaje(valor) {
  return valor === null || valor === undefined ? '—' : `${Number(valor).toLocaleString('es-CL', { maximumFractionDigits: 1 })}%`;
}

export function promedio(valor) {
  return valor === null || valor === undefined ? '—' : Number(valor).toFixed(1);
}

export function mensajeError(err, porDefecto) {
  return err?.response?.data?.message || porDefecto;
}
