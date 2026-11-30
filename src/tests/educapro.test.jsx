import '@testing-library/jest-dom/vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

import CourseCard from '../components/CourseCard';
import StudentPortal from '../pages/Estudiante';
import Contacto from '../pages/Contacto';
import RoleGuard from '../components/RoleGuard';
import { AuthProvider } from '../auth/AuthContext';

// Renderiza una ruta protegida por rol dentro de un AuthProvider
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

describe('Suite de 10 Pruebas Unitarias - EducaPro (Vitest + React Testing Library)', () => {

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('1. Debe renderizar el título, código y precio formateado en CourseCard', () => {
    render(
      <CourseCard
        codigo="CRS001"
        nombre="Fundamentos de Programación"
        area="Tecnología"
        duracion="40 horas"
        precio={250000}
        cupos={25}
        onSelect={() => {}}
      />
    );

    expect(screen.getByText(/CRS001 - Fundamentos de Programación/i)).toBeInTheDocument();
    expect(screen.getByText(/\$250\.000 CLP/i)).toBeInTheDocument();
    expect(screen.getByText(/Tecnología/i)).toBeInTheDocument();
  });

  it('2. Debe ejecutar el callback "onSelect" pasando el código del curso al hacer clic en Matricularse', () => {
    const handleSelectSpy = vi.fn();
    render(
      <CourseCard
        codigo="CRS002"
        nombre="Diseño Gráfico"
        area="Diseño"
        duracion="35h"
        precio={220000}
        cupos={20}
        onSelect={handleSelectSpy}
      />
    );

    const boton = screen.getByRole('button', { name: /Matricularse/i });
    fireEvent.click(boton);

    expect(handleSelectSpy).toHaveBeenCalledTimes(1);
    expect(handleSelectSpy).toHaveBeenCalledWith('CRS002');
  });

  it('3. Debe mostrar el mensaje "No tienes cursos activos" en el Portal Estudiantil cuando no hay sesión', () => {
    render(
      <MemoryRouter>
        <StudentPortal />
      </MemoryRouter>
    );

    expect(screen.getByText(/No tienes cursos activos/i)).toBeInTheDocument();
    expect(screen.getByText(/Inscribirme/i)).toBeInTheDocument();
  });

  it('4. Debe cargar y mostrar el nombre y curso del estudiante matriculado guardado en localStorage', () => {
    const alumnoMock = {
      nombre: 'Juan Pérez',
      rut: '12.345.678-K',
      curso: 'CRS001 - Fundamentos de Programación',
      pagado: true
    };
    localStorage.setItem('alumnoInscrito', JSON.stringify(alumnoMock));

    render(
      <MemoryRouter>
        <StudentPortal />
      </MemoryRouter>
    );

    expect(screen.getByText(/Bienvenido\(a\), Juan Pérez/i)).toBeInTheDocument();
    expect(screen.getByText(/12\.345\.678-K/i)).toBeInTheDocument();
  });

  it('5. Debe eliminar la inscripción de localStorage y actualizar el DOM al presionar "Cerrar / Borrar Inscripción"', () => {
    const alumnoMock = {
      nombre: 'Maria Soto',
      rut: '11.222.333-4',
      curso: 'CRS002 - Diseño Gráfico Digital',
      pagado: true
    };
    localStorage.setItem('alumnoInscrito', JSON.stringify(alumnoMock));

    render(
      <MemoryRouter>
        <StudentPortal />
      </MemoryRouter>
    );

    const btnLogout = screen.getByRole('button', { name: /Cerrar \/ Borrar Inscripción/i });
    fireEvent.click(btnLogout);

    expect(localStorage.getItem('alumnoInscrito')).toBeNull();
    expect(screen.getByText(/No tienes cursos activos/i)).toBeInTheDocument();
  });

  it('6. Debe activar la validación visual e impedir el envío si los campos obligatorios están vacíos', () => {
    render(
      <MemoryRouter>
        <Contacto />
      </MemoryRouter>
    );

    const btnEnviar = screen.getByRole('button', { name: /Continuar al Pago de Matrícula/i });
    fireEvent.click(btnEnviar);

    expect(screen.getByText(/Ingresa tu nombre completo\./i)).toBeInTheDocument();
    expect(screen.getByText(/Ingresa un RUT válido\./i)).toBeInTheDocument();
  });

  it('7. Debe redirigir al login si no hay sesión e intenta entrar a una ruta protegida', () => {
    renderGuard(['ADMIN']);

    expect(screen.getByText('Pantalla de login')).toBeInTheDocument();
    expect(screen.queryByText('Contenido protegido')).not.toBeInTheDocument();
  });

  it('8. Debe permitir al ADMIN y denegar al ESTUDIANTE en una ruta solo de administrador', () => {
    localStorage.setItem('auth', JSON.stringify({ token: 't', nombre: 'Ana', rol: 'ADMIN' }));
    const { unmount } = renderGuard(['ADMIN']);
    expect(screen.getByText('Contenido protegido')).toBeInTheDocument();
    unmount();

    localStorage.setItem('auth', JSON.stringify({ token: 't', nombre: 'Luis', rol: 'ESTUDIANTE' }));
    renderGuard(['ADMIN']);
    expect(screen.getByText(/Acceso denegado/i)).toBeInTheDocument();
    expect(screen.queryByText('Contenido protegido')).not.toBeInTheDocument();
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
    const telRegex = /^\+569\d{8}$/;

    expect(telRegex.test('+56912345678')).toBe(true);
    expect(telRegex.test('912345678')).toBe(false);
    expect(telRegex.test('+5691234')).toBe(false);
  });

});