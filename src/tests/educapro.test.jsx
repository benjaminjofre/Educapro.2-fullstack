import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import axios from 'axios';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

import CourseCard from '../components/CourseCard';
import RoleGuard from '../components/RoleGuard';
import NavigationBar from '../components/NavigationBar';
import { AuthProvider, useAuth } from '../auth/AuthContext';
import { CarritoProvider } from '../carrito/CarritoContext';
import { ROLES } from '../App';
import {
  runValido, normalizarRun, calcularDv, correoValido, claveValida, telefonoValido, notaValida, clp,
} from '../utils/validaciones';
import { mockApi, restaurarApi, respuesta, sesion } from './apiMock';

// Renderiza una ruta protegida por rol dentro de los proveedores de la app
const renderGuard = (roles) =>
  render(
    <MemoryRouter initialEntries={['/panel']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<div>Pantalla de login</div>} />
          <Route
            path="/panel"
            element={
              <RoleGuard roles={roles}>
                <div>Contenido protegido</div>
              </RoleGuard>
            }
          />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );

describe('EducaPro - componentes, seguridad y validaciones', () => {

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
    // Por defecto /auth/me responde con un usuario genérico
    mockApi({ 'GET /api/v1/auth/me': { nombreCompleto: 'Usuario', rol: 'ESTUDIANTE' } });
  });

  afterEach(() => restaurarApi());

  it('1. Debe renderizar el título, código y precio formateado en CourseCard', () => {
    render(
      <CourseCard codigo="CRS001" nombre="Fundamentos de Programación" area="Tecnología"
        duracion="40 horas" precio={250000} cupos={25} onSelect={() => {}} />
    );

    expect(screen.getByText(/CRS001 - Fundamentos de Programación/i)).toBeInTheDocument();
    expect(screen.getByText(/\$250\.000 CLP/i)).toBeInTheDocument();
    expect(screen.getByText(/Tecnología/i)).toBeInTheDocument();
  });

  it('2. Debe ejecutar "onSelect" con el código del curso al hacer clic en Matricularse', () => {
    const handleSelectSpy = vi.fn();
    render(
      <CourseCard codigo="CRS002" nombre="Diseño Gráfico" area="Diseño" duracion="35h"
        precio={220000} cupos={20} onSelect={handleSelectSpy} />
    );

    fireEvent.click(screen.getByRole('button', { name: /Matricularse/i }));

    expect(handleSelectSpy).toHaveBeenCalledTimes(1);
    expect(handleSelectSpy).toHaveBeenCalledWith('CRS002');
  });

  it('3. CourseCard muestra el precio de oferta y bloquea la compra si no quedan cupos', () => {
    const agregar = vi.fn();
    const { rerender } = render(
      <CourseCard codigo="CRS003" nombre="Marketing" area="Marketing" duracion="30h" precio={200000}
        precioOferta={150000} enOferta cupos={5} onSelect={() => {}} onAgregar={agregar} />
    );

    // Precio normal tachado + precio de oferta destacado
    expect(screen.getByText('Oferta')).toBeInTheDocument();
    expect(screen.getByText(/\$150\.000 CLP/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Agregar al carrito/i }));
    expect(agregar).toHaveBeenCalledWith('CRS003');

    // Sin cupos disponibles: botones deshabilitados
    rerender(
      <CourseCard codigo="CRS003" nombre="Marketing" area="Marketing" duracion="30h" precio={200000}
        cupos={0} onSelect={() => {}} onAgregar={agregar} />
    );
    expect(screen.getByText('Sin cupos')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Matricularse/i })).toBeDisabled();
  });

  it('4. Debe redirigir al login si no hay sesión e intenta entrar a una ruta protegida', () => {
    renderGuard(['ADMIN']);

    expect(screen.getByText('Pantalla de login')).toBeInTheDocument();
    expect(screen.queryByText('Contenido protegido')).not.toBeInTheDocument();
  });

  it('5. Debe permitir al ADMIN y denegar al ESTUDIANTE en una ruta solo de administrador', () => {
    sesion('ADMIN');
    const { unmount } = renderGuard(ROLES.ADMIN);
    expect(screen.getByText('Contenido protegido')).toBeInTheDocument();
    unmount();

    sesion('ESTUDIANTE');
    renderGuard(ROLES.ADMIN);
    expect(screen.getByText(/Acceso denegado/i)).toBeInTheDocument();
    expect(screen.queryByText('Contenido protegido')).not.toBeInTheDocument();
  });

  it('6. Los paneles académicos aceptan a PROFESOR, COORDINADOR y DIRECTOR (y no a VENDEDOR)', () => {
    for (const [rol, roles] of [['PROFESOR', ROLES.PROFESOR], ['COORDINADOR', ROLES.COORDINADOR], ['DIRECTOR', ROLES.DIRECTOR]]) {
      sesion(rol);
      const { unmount } = renderGuard(roles);
      expect(screen.getByText('Contenido protegido')).toBeInTheDocument();
      unmount();
    }

    sesion('VENDEDOR');
    renderGuard(ROLES.DIRECTOR);
    expect(screen.getByText(/Acceso denegado/i)).toBeInTheDocument();
  });

  it('7. La barra de navegación muestra los enlaces propios del rol y el carrito del estudiante', () => {
    sesion('PROFESOR');
    const { unmount } = render(
      <MemoryRouter><AuthProvider><CarritoProvider><NavigationBar /></CarritoProvider></AuthProvider></MemoryRouter>
    );
    expect(screen.getByRole('link', { name: 'Portal Docente' })).toBeInTheDocument();
    expect(screen.queryByText(/Carrito/)).not.toBeInTheDocument();
    unmount();

    sesion('ESTUDIANTE');
    localStorage.setItem('carrito', JSON.stringify([{ codigo: 'CRS001', nombre: 'X', precio: 1000, cantidad: 2 }]));
    render(
      <MemoryRouter><AuthProvider><CarritoProvider><NavigationBar /></CarritoProvider></AuthProvider></MemoryRouter>
    );
    expect(screen.getByRole('link', { name: 'Mi Portal' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Carrito\s*2/ })).toBeInTheDocument();
  });

  it('8. Valida RUN con dígito verificador, dominios de correo y largo de contraseña', () => {
    expect(calcularDv('12345678')).toBe('5');
    expect(runValido('12.345.678-5')).toBe(true);
    expect(runValido('123456785')).toBe(true);
    expect(runValido('12345678-K')).toBe(false);
    expect(normalizarRun('12.345.678-k')).toBe('12345678K');

    expect(correoValido('ana@duoc.cl')).toBe(true);
    expect(correoValido('profe@profesor.duoc.cl')).toBe(true);
    expect(correoValido('ana@gmail.com')).toBe(true);
    expect(correoValido('ana@hotmail.com')).toBe(false);

    expect(claveValida('abc')).toBe(false);
    expect(claveValida('abcd')).toBe(true);
    expect(claveValida('abcdefghijk')).toBe(false);

    expect(notaValida('7.0')).toBe(true);
    expect(notaValida('0.5')).toBe(false);
    expect(clp(250000)).toBe('$250.000');
  });

  it('9. Debe simular (Mock) una respuesta asíncrona de Axios para la obtención del catálogo de cursos', async () => {
    const mockCursos = [
      { codigo: 'CRS001', nombre: 'Programación', precio: 250000 },
      { codigo: 'CRS002', nombre: 'Diseño', precio: 220000 }
    ];

    vi.spyOn(axios, 'get').mockResolvedValueOnce({ data: mockCursos });

    const response = await axios.get('/api/v1/cursos');

    expect(axios.get).toHaveBeenCalledWith('/api/v1/cursos');
    expect(response.data.length).toBe(2);
    expect(response.data[0].codigo).toBe('CRS001');
  });

  it('10. Debe validar correctamente la Expresión Regular para formato de teléfono chileno (+569XXXXXXXX)', () => {
    expect(telefonoValido('+56912345678')).toBe(true);
    expect(telefonoValido('+569 1234 5678')).toBe(true);
    expect(telefonoValido('912345678')).toBe(false);
    expect(telefonoValido('+5691234')).toBe(false);
  });

  it('11. Renueva el token con /auth/refresh ante un 401 y reintenta la petición original', async () => {
    sesion('ESTUDIANTE');
    let intentos = 0;
    const llamadas = mockApi({
      'GET /api/v1/auth/me': { nombreCompleto: 'Usuario ESTUDIANTE', rol: 'ESTUDIANTE', email: 'e@educapro.cl' },
      // La primera vez el token está vencido; la segunda (ya renovado) responde bien
      'GET /api/v1/boletas/mias': () => (++intentos === 1 ? respuesta(401, { message: 'token expirado' }) : [{ id: 7 }]),
      'POST /api/v1/auth/refresh': {
        token: 'nuevo', refreshToken: 'refresh-nuevo', nombre: 'Usuario ESTUDIANTE', email: 'e@educapro.cl', rol: 'ESTUDIANTE',
      },
    });

    let datos;
    function Consumidor() {
      const { auth } = useAuth();
      return <span>token:{auth?.token}</span>;
    }
    render(<MemoryRouter><AuthProvider><Consumidor /></AuthProvider></MemoryRouter>);

    // Espera a que el interceptor quede registrado (efecto del AuthProvider)
    await waitFor(() => expect(llamadas.some((l) => l.url === '/api/v1/auth/me')).toBe(true));
    datos = (await axios.get('/api/v1/boletas/mias')).data;

    expect(datos).toEqual([{ id: 7 }]);
    expect(llamadas.find((l) => l.url === '/api/v1/auth/refresh').body).toEqual({ refreshToken: 'refresh-ESTUDIANTE' });
    const reintento = llamadas.filter((l) => l.url === '/api/v1/boletas/mias')[1];
    expect(reintento.headers.Authorization).toBe('Bearer nuevo');
    expect(await screen.findByText('token:nuevo')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('auth')).token).toBe('nuevo');
  });

  it('12. Cierra la sesión si /auth/me responde 401 y el refresh también falla', async () => {
    sesion('ADMIN');
    mockApi({
      'GET /api/v1/auth/me': respuesta(401, { message: 'token inválido' }),
      'POST /api/v1/auth/refresh': respuesta(401, { message: 'refresh inválido' }),
    });

    renderGuard(ROLES.ADMIN);

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument();
    expect(localStorage.getItem('auth')).toBeNull();
  });
});
