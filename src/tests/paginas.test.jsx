import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

import { AuthProvider } from '../auth/AuthContext';
import { CarritoProvider } from '../carrito/CarritoContext';
import Home from '../pages/Home';
import Acceso from '../pages/Acceso';
import Contacto from '../pages/Contacto';
import Carrito from '../pages/Carrito';
import Pago from '../pages/Pago';
import Estudiante from '../pages/Estudiante';
import Profesor from '../pages/Profesor';
import Coordinador from '../pages/Coordinador';
import Director from '../pages/Director';
import Estadisticas from '../pages/Estadisticas';
import Vendedor from '../pages/Vendedor';
import Admin from '../pages/Admin';
import AdminCursos from '../pages/AdminCursos';
import { Rutas } from '../App';
import { mockApi, restaurarApi, respuesta, sesion } from './apiMock';

// Monta una página con los proveedores reales y rutas de destino "marcadoras"
// para poder comprobar a dónde navega después de una acción.
function montar(pagina, { ruta = '/', patron = ruta } = {}) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <AuthProvider>
        <CarritoProvider>
          <Routes>
            <Route path={patron} element={pagina} />
            <Route path="/" element={patron === '/' ? pagina : <div>Destino inicio</div>} />
            <Route path="/login" element={<div>Destino login</div>} />
            <Route path="/pago/:id" element={<div>Destino pago</div>} />
            <Route path="/profesor" element={<div>Destino profesor</div>} />
            <Route path="/contacto" element={<div>Destino contacto</div>} />
          </Routes>
        </CarritoProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}

// Catálogo de ejemplo tal como lo entrega ms-catalogo a través del gateway
const CURSOS = [
  { codigo: 'CRS001', nombre: 'Fundamentos de Programación', area: 'Tecnología', duracion: '40 horas',
    precio: 250000, precioOferta: null, enOferta: false, precioVigente: 250000, disponible: 10,
    totalAnual: 850, cuposSeccion: 25, profesor: 'Profesor Demo', profesorId: 5 },
  { codigo: 'CRS002', nombre: 'Diseño Gráfico Digital', area: 'Diseño', duracion: '35 horas',
    precio: 220000, precioOferta: 180000, enOferta: true, precioVigente: 180000, disponible: 0,
    totalAnual: 600, cuposSeccion: 20, profesor: 'María González', profesorId: null },
];

const ME_ESTUDIANTE = {
  id: 3, run: '123456785', nombre: 'Eva', apellidos: 'Estudiante', nombreCompleto: 'Eva Estudiante',
  email: 'estudiante@educapro.cl', rol: 'ESTUDIANTE', direccion: 'Calle 1', region: 'Valparaíso', comuna: 'Viña del Mar',
};

describe('EducaPro - páginas conectadas al gateway /api/v1', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => restaurarApi());

  it('1. Home carga el catálogo desde /api/v1/cursos y filtra por categoría', async () => {
    const llamadas = mockApi({
      'GET /api/v1/cursos': CURSOS,
      'GET /api/v1/categorias': [{ id: 1, nombre: 'Tecnología' }, { id: 2, nombre: 'Diseño' }],
    });
    montar(<Home />);

    expect(await screen.findAllByTestId('course-card')).toHaveLength(2);
    expect(screen.getByText('Oferta')).toBeInTheDocument();

    await screen.findByRole('option', { name: 'Diseño' });
    fireEvent.change(screen.getByLabelText('Categoría'), { target: { value: 'Diseño' } });

    await waitFor(() => {
      const filtrada = llamadas.filter((l) => l.url === '/api/v1/cursos').at(-1);
      expect(filtrada.params).toEqual({ categoria: 'Diseño' });
    });
  });

  it('2. Home envía al login si un visitante intenta matricularse', async () => {
    mockApi({ 'GET /api/v1/cursos': CURSOS, 'GET /api/v1/categorias': [] });
    montar(<Home />);

    const [primera] = await screen.findAllByTestId('course-card');
    fireEvent.click(within(primera).getByRole('button', { name: /Matricularse/i }));

    expect(await screen.findByText('Destino login')).toBeInTheDocument();
  });

  it('3. Home agrega cursos al carrito del estudiante (persistido en localStorage)', async () => {
    sesion('ESTUDIANTE');
    mockApi({ 'GET /api/v1/cursos': CURSOS, 'GET /api/v1/categorias': [], 'GET /api/v1/auth/me': ME_ESTUDIANTE });
    montar(<Home />);

    const [primera] = await screen.findAllByTestId('course-card');
    fireEvent.click(within(primera).getByRole('button', { name: /Agregar al carrito/i }));

    expect(await screen.findByText(/se agregó al carrito/)).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('carrito'))).toEqual([
      { codigo: 'CRS001', nombre: 'Fundamentos de Programación', precio: 250000, cantidad: 1 },
    ]);
  });

  it('4. El registro valida RUN, correo y contraseña antes de llamar al backend', async () => {
    const llamadas = mockApi({});
    montar(<Acceso />, { ruta: '/login' });

    fireEvent.click(screen.getByRole('button', { name: /Regístrate/i }));
    fireEvent.change(screen.getByLabelText(/RUN/), { target: { value: '12345678K' } });
    fireEvent.change(screen.getByLabelText(/Correo electrónico/), { target: { value: 'ana@hotmail.com' } });
    fireEvent.change(screen.getByLabelText(/^Contraseña$/), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: /Crear cuenta/i }));

    expect(screen.getByText(/RUN inválido/)).toBeInTheDocument();
    expect(screen.getByText(/Solo se permiten correos/)).toBeInTheDocument();
    expect(screen.getByText(/entre 4 y 10 caracteres/)).toBeInTheDocument();
    // Ninguna petición sale si el formulario no es válido
    expect(llamadas).toHaveLength(0);
  });

  it('5. El registro envía todos los campos que exige ms-usuarios', async () => {
    const llamadas = mockApi({
      'POST /api/v1/auth/register': respuesta(201, {
        token: 't', refreshToken: 'r', nombre: 'Ana Pérez', email: 'ana@duoc.cl', rol: 'ESTUDIANTE',
      }),
      'GET /api/v1/auth/me': { nombreCompleto: 'Ana Pérez', rol: 'ESTUDIANTE' },
    });
    montar(<Acceso />, { ruta: '/login', patron: '/login' });

    fireEvent.click(screen.getByRole('button', { name: /Regístrate/i }));
    const escribir = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
    escribir(/RUN/, '12.345.678-5');
    escribir(/^Nombre$/, 'Ana');
    escribir(/Apellidos/, 'Pérez');
    escribir(/Correo electrónico/, 'ana@duoc.cl');
    escribir(/^Contraseña$/, 'clave1');
    escribir(/Confirmar contraseña/, 'clave1');
    escribir(/Región/, 'Valparaíso');
    escribir(/Comuna/, 'Viña del Mar');
    escribir(/Dirección/, 'Av. Siempre Viva 123');
    fireEvent.click(screen.getByRole('button', { name: /Crear cuenta/i }));

    expect(await screen.findByText('Destino inicio')).toBeInTheDocument();
    expect(llamadas[0].body).toEqual({
      run: '123456785', nombre: 'Ana', apellidos: 'Pérez', email: 'ana@duoc.cl', password: 'clave1',
      fechaNacimiento: null, region: 'Valparaíso', comuna: 'Viña del Mar', direccion: 'Av. Siempre Viva 123',
    });
    expect(JSON.parse(localStorage.getItem('auth')).refreshToken).toBe('r');
  });

  it('6. El login redirige según el rol devuelto en el JWT (PROFESOR -> /profesor)', async () => {
    mockApi({
      'POST /api/v1/auth/login': { token: 't', refreshToken: 'r', nombre: 'Pablo', email: 'profesor@educapro.cl', rol: 'PROFESOR' },
      'GET /api/v1/auth/me': { nombreCompleto: 'Pablo', rol: 'PROFESOR' },
    });
    montar(<Acceso />, { ruta: '/login', patron: '/login' });

    fireEvent.change(screen.getByLabelText(/Correo electrónico/), { target: { value: 'profesor@educapro.cl' } });
    fireEvent.change(screen.getByLabelText(/Contraseña/), { target: { value: 'profesor123' } });
    fireEvent.click(screen.getByRole('button', { name: /Ingresar/i }));

    expect(await screen.findByText('Destino profesor')).toBeInTheDocument();
  });

  it('7. El login muestra el mensaje de error del backend ({status, message})', async () => {
    mockApi({ 'POST /api/v1/auth/login': respuesta(401, { status: 401, message: 'Credenciales inválidas' }) });
    montar(<Acceso />, { ruta: '/login', patron: '/login' });

    fireEvent.change(screen.getByLabelText(/Correo electrónico/), { target: { value: 'x@duoc.cl' } });
    fireEvent.change(screen.getByLabelText(/Contraseña/), { target: { value: 'malaclave' } });
    fireEvent.click(screen.getByRole('button', { name: /Ingresar/i }));

    expect(await screen.findByText('Credenciales inválidas')).toBeInTheDocument();
  });

  it('8. Inscripción: activa la validación visual e impide el envío si los campos están vacíos', async () => {
    const llamadas = mockApi({ 'GET /api/v1/cursos': CURSOS, 'GET /api/v1/auth/me': respuesta(403, {}) });
    montar(<Contacto />, { ruta: '/contacto', patron: '/contacto' });

    fireEvent.click(screen.getByRole('button', { name: /Continuar al Pago de Matrícula/i }));

    expect(screen.getByText(/Ingresa tu nombre completo\./i)).toBeInTheDocument();
    expect(screen.getByText(/Ingresa un RUT válido\./i)).toBeInTheDocument();
    expect(llamadas.some((l) => l.metodo === 'POST')).toBe(false);
  });

  it('9. Inscripción: precarga los datos del usuario y crea la boleta en /api/v1/inscribir', async () => {
    sesion('ESTUDIANTE');
    const llamadas = mockApi({
      'GET /api/v1/cursos': CURSOS,
      'GET /api/v1/auth/me': ME_ESTUDIANTE,
      'POST /api/v1/inscribir': respuesta(201, { message: 'Inscripción registrada', data: { id: 42 } }),
    });
    montar(<Contacto />, { ruta: '/contacto?curso=CRS001', patron: '/contacto' });

    // El RUN y el nombre vienen de /auth/me y el curso del parámetro ?curso=
    expect(await screen.findByDisplayValue('Eva Estudiante')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText(/Curso a Inscribir/)).toHaveValue('CRS001'));
    fireEvent.change(screen.getByLabelText(/Teléfono/), { target: { value: '+56912345678' } });
    fireEvent.click(screen.getByRole('button', { name: /Continuar al Pago/i }));

    expect(await screen.findByText(/Inscripción registrada con éxito/)).toBeInTheDocument();
    expect(await screen.findByText('Destino pago', {}, { timeout: 2000 })).toBeInTheDocument();
    expect(llamadas.find((l) => l.url === '/api/v1/inscribir').body).toEqual({
      nombre: 'Eva Estudiante', rut: '123456785', email: 'estudiante@educapro.cl',
      telefono: '+56912345678', curso: 'CRS001 - Fundamentos de Programación',
    });
  });

  it('10. Carrito: el checkout envía los ítems a /api/v1/boletas y vacía el carrito', async () => {
    sesion('ESTUDIANTE');
    localStorage.setItem('carrito', JSON.stringify([
      { codigo: 'CRS001', nombre: 'Fundamentos', precio: 250000, cantidad: 1 },
      { codigo: 'CRS002', nombre: 'Diseño', precio: 180000, cantidad: 2 },
    ]));
    const llamadas = mockApi({
      'GET /api/v1/auth/me': ME_ESTUDIANTE,
      'POST /api/v1/boletas': respuesta(201, { message: 'Orden creada', data: { id: 9 } }),
    });
    montar(<Carrito />, { ruta: '/carrito', patron: '/carrito' });

    expect(screen.getByText('$610.000')).toBeInTheDocument();
    // Los datos de facturación se completan con /auth/me
    expect(await screen.findByDisplayValue('Viña del Mar')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Comprar ahora/i }));

    expect(await screen.findByText('Destino pago')).toBeInTheDocument();
    const compra = llamadas.find((l) => l.url === '/api/v1/boletas').body;
    expect(compra.items).toEqual([{ codigo: 'CRS001', cantidad: 1 }, { codigo: 'CRS002', cantidad: 2 }]);
    expect(compra).toMatchObject({ nombre: 'Eva', apellidos: 'Estudiante', region: 'Valparaíso' });
    expect(localStorage.getItem('carrito')).toBeNull();
  });

  it('11. Pago: paga la boleta pendiente con /boletas/{id}/pagar y muestra el resultado', async () => {
    sesion('ESTUDIANTE');
    const pendiente = {
      id: 9, estado: 'PENDIENTE', pagado: false, total: 250000, nombre: 'Eva Estudiante', rut: '123456785',
      detalles: [{ codigo: 'CRS001', nombre: 'Fundamentos', cantidad: 1, precioUnitario: 250000, subtotal: 250000 }],
    };
    let pagada = false;
    mockApi({
      'GET /api/v1/auth/me': ME_ESTUDIANTE,
      'GET /api/v1/boletas/mias': () => [pagada ? { ...pendiente, estado: 'PAGADA', pagado: true } : pendiente],
      'POST /api/v1/boletas/9/pagar': () => {
        pagada = true;
        return { message: 'Pago completado con éxito', data: { ...pendiente, estado: 'PAGADA', pagado: true } };
      },
    });
    montar(<Pago />, { ruta: '/pago/9', patron: '/pago/:id' });

    expect(await screen.findByText(/Resumen de la Orden N° 9/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Número de Tarjeta/), { target: { value: '4500 0000 0000 0000' } });
    fireEvent.change(screen.getByLabelText('MM/AA'), { target: { value: '12/28' } });
    fireEvent.change(screen.getByLabelText('CVC'), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: /Confirmar Pago/i }));

    expect(await screen.findByText('¡Pago realizado con éxito!')).toBeInTheDocument();
    expect(await screen.findByText('PAGADA')).toBeInTheDocument();
  });

  it('12. Portal estudiantil sin matrículas muestra "No tienes cursos activos"', async () => {
    sesion('ESTUDIANTE');
    mockApi({
      'GET /api/v1/auth/me': ME_ESTUDIANTE,
      'GET /api/v1/estudiante/cursos': [],
      'GET /api/v1/estudiante/calificaciones': [],
      'GET /api/v1/estudiante/asistencias': [],
    });
    montar(<Estudiante />, { ruta: '/estudiante', patron: '/estudiante' });

    expect(await screen.findByText(/No tienes cursos activos/i)).toBeInTheDocument();
    expect(screen.getByText(/Inscribirme/i)).toBeInTheDocument();
  });

  it('13. Portal estudiantil muestra promedio, asistencia y notas desde ms-academico', async () => {
    sesion('ESTUDIANTE', { nombre: 'Eva Estudiante' });
    mockApi({
      'GET /api/v1/auth/me': ME_ESTUDIANTE,
      'GET /api/v1/estudiante/cursos': [{
        cursoCodigo: 'CRS001', cursoNombre: 'Fundamentos', profesor: 'Profesor Demo', calificaciones: 2,
        promedio: 5.5, aprobado: true, clasesRegistradas: 4, porcentajeAsistencia: 75,
      }],
      'GET /api/v1/estudiante/calificaciones': [
        { id: 1, cursoCodigo: 'CRS001', evaluacion: 'Prueba 1', nota: 6.0, fecha: '2026-11-01' },
      ],
      'GET /api/v1/estudiante/asistencias': [
        { id: 1, cursoCodigo: 'CRS001', fecha: '2026-11-02', presente: false },
      ],
    });
    montar(<Estudiante />, { ruta: '/estudiante', patron: '/estudiante' });

    expect(await screen.findByText(/Bienvenido\(a\), Eva Estudiante/)).toBeInTheDocument();
    expect(screen.getByText('5.5')).toBeInTheDocument();
    expect(screen.getByText('Aprobado')).toBeInTheDocument();
    expect(screen.getByText('Prueba 1')).toBeInTheDocument();
    expect(screen.getByText('Ausente')).toBeInTheDocument();
  });

  it('14. Profesor: lista sus cursos y registra una calificación válida', async () => {
    sesion('PROFESOR');
    const llamadas = mockApi({
      'GET /api/v1/auth/me': { nombreCompleto: 'Usuario PROFESOR', rol: 'PROFESOR' },
      'GET /api/v1/profesor/cursos': [CURSOS[0]],
      'GET /api/v1/cursos/CRS001/estudiantes': [
        { id: 3, run: '123456785', nombre: 'Eva Estudiante', email: 'e@duoc.cl', promedio: null, porcentajeAsistencia: null },
      ],
      'GET /api/v1/cursos/CRS001/calificaciones': [],
      'POST /api/v1/calificaciones': respuesta(201, { id: 1 }),
    });
    montar(<Profesor />, { ruta: '/profesor', patron: '/profesor' });

    // Las pestañas quedan montadas, por eso el nombre aparece en más de una tabla
    expect((await screen.findAllByText('Eva Estudiante', { selector: 'td' })).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('tab', { name: 'Calificaciones' }));
    fireEvent.change(screen.getByLabelText('Estudiante'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('Evaluación'), { target: { value: 'Prueba 1' } });
    fireEvent.change(screen.getByLabelText('Nota'), { target: { value: '6.5' } });
    fireEvent.click(screen.getByRole('button', { name: '+' }));

    expect(await screen.findByText('Calificación registrada.')).toBeInTheDocument();
    expect(llamadas.find((l) => l.url === '/api/v1/calificaciones').body).toMatchObject({
      cursoCodigo: 'CRS001', estudianteId: 3, evaluacion: 'Prueba 1', nota: 6.5,
    });
  });

  it('15. Profesor: guarda la asistencia del día con un registro por estudiante', async () => {
    sesion('PROFESOR');
    const llamadas = mockApi({
      'GET /api/v1/auth/me': { nombreCompleto: 'Usuario PROFESOR', rol: 'PROFESOR' },
      'GET /api/v1/profesor/cursos': [CURSOS[0]],
      'GET /api/v1/cursos/CRS001/estudiantes': [
        { id: 3, nombre: 'Eva' }, { id: 4, nombre: 'Leo' },
      ],
      'GET /api/v1/cursos/CRS001/calificaciones': [],
      'POST /api/v1/asistencias': respuesta(201, []),
    });
    montar(<Profesor />, { ruta: '/profesor', patron: '/profesor' });

    await screen.findAllByText('Leo', { selector: 'td' });
    fireEvent.click(screen.getByRole('tab', { name: 'Asistencia' }));
    fireEvent.click(screen.getByLabelText('Presente Leo'));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar asistencia' }));

    expect(await screen.findByText(/Asistencia del .* guardada/)).toBeInTheDocument();
    expect(llamadas.find((l) => l.url === '/api/v1/asistencias').body.registros).toEqual([
      { estudianteId: 3, presente: true }, { estudianteId: 4, presente: false },
    ]);
  });

  it('16. Coordinador: asigna un profesor con PUT /cursos/{codigo}/profesor', async () => {
    sesion('COORDINADOR');
    const llamadas = mockApi({
      'GET /api/v1/auth/me': { nombreCompleto: 'Usuario COORDINADOR', rol: 'COORDINADOR' },
      'GET /api/v1/cursos': CURSOS,
      'GET /api/v1/profesores': [{ id: 5, nombreCompleto: 'Profesor Demo', email: 'profesor@educapro.cl' }],
      'PUT /api/v1/cursos/CRS002/profesor': { ...CURSOS[1], profesor: 'Profesor Demo', profesorId: 5 },
    });
    montar(<Coordinador />, { ruta: '/coordinador', patron: '/coordinador' });

    await screen.findByRole('option', { name: /Profesor Demo \(profesor@educapro.cl\)/ });
    fireEvent.change(screen.getByLabelText('Curso:'), { target: { value: 'CRS002' } });
    fireEvent.change(screen.getByLabelText('Profesor:'), { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Asignar Profesor' }));

    expect(await screen.findByText(/asignado\/a a Diseño Gráfico Digital/)).toBeInTheDocument();
    expect(llamadas.find((l) => l.metodo === 'PUT').body).toEqual({ profesorId: 5 });
  });

  it('17. Director: muestra los indicadores de /reportes/academico', async () => {
    sesion('DIRECTOR');
    mockApi({
      'GET /api/v1/auth/me': { nombreCompleto: 'Usuario DIRECTOR', rol: 'DIRECTOR' },
      'GET /api/v1/reportes/academico': {
        totalCursos: 2, cursosSinProfesor: 1, totalMatriculas: 3, promedioGeneral: 5.25,
        porcentajeAprobacion: 66.7, porcentajeAsistencia: 80,
        cursos: [{ codigo: 'CRS001', nombre: 'Fundamentos', categoria: 'Tecnología', profesor: 'Profesor Demo',
          inscritos: 3, promedio: 5.25, porcentajeAprobacion: 66.7, porcentajeAsistencia: 80 }],
      },
    });
    montar(<Director />, { ruta: '/director', patron: '/director' });

    expect(await screen.findByText('1 / 2')).toBeInTheDocument();
    // El promedio aparece en la tarjeta general y en la fila del curso
    expect(screen.getAllByText('5.3')).toHaveLength(2);
    expect(screen.getByText('En riesgo')).toBeInTheDocument();
  });

  it('18. Estadísticas (ADMIN): usa los datos reales de /api/v1/stats', async () => {
    sesion('ADMIN');
    mockApi({
      'GET /api/v1/auth/me': { nombreCompleto: 'Usuario ADMIN', rol: 'ADMIN' },
      'GET /api/v1/stats': {
        totalMatriculas: 3201, tasaAprobacion: '87%', tiempoCertificacion: '24h', ventasTotales: 500000,
        boletasPagadas: 2, boletasPendientes: 1, boletasRechazadas: 0, totalUsuarios: 6, totalCursos: 5, cursosStockCritico: 1,
      },
      'GET /api/v1/reportes/academico': { cursos: [] },
    });
    montar(<Estadisticas />, { ruta: '/estadisticas', patron: '/estadisticas' });

    expect(await screen.findByText('87%')).toBeInTheDocument();
    expect(screen.getByText('3.201')).toBeInTheDocument();
    expect(screen.getByText('$500.000')).toBeInTheDocument();
  });

  it('19. Vendedor: lista órdenes y avisa de cursos con stock crítico', async () => {
    sesion('VENDEDOR');
    mockApi({
      'GET /api/v1/auth/me': { nombreCompleto: 'Usuario VENDEDOR', rol: 'VENDEDOR' },
      'GET /api/v1/cursos': CURSOS,
      'GET /api/v1/cursos/stock': [{ codigo: 'CRS002', nombre: 'Diseño', stockTotal: 600, vendidos: 600, disponible: 0, stockCritico: 5, critico: true }],
      'GET /api/v1/boletas': [{ id: 1, estado: 'RECHAZADA', total: 1000, nombre: 'Eva', detalles: [{ codigo: 'CRS001' }] }],
    });
    montar(<Vendedor />, { ruta: '/vendedor', patron: '/vendedor' });

    expect(await screen.findByText(/CRS002 \(0 cupos\)/)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Órdenes (1)' })).toBeInTheDocument();
  });

  it('20. Admin: muestra el error del backend al no poder eliminar un usuario (409)', async () => {
    sesion('ADMIN');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    mockApi({
      'GET /api/v1/auth/me': { nombreCompleto: 'Usuario ADMIN', rol: 'ADMIN' },
      'GET /api/v1/usuarios': [{ id: 3, run: '123456785', nombreCompleto: 'Eva Estudiante', email: 'e@duoc.cl', rol: 'ESTUDIANTE' }],
      'DELETE /api/v1/usuarios/3': respuesta(409, { status: 409, message: 'El usuario tiene compras registradas' }),
    });
    montar(<Admin />, { ruta: '/admin', patron: '/admin' });

    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }));

    expect(await screen.findByText('El usuario tiene compras registradas')).toBeInTheDocument();
  });

  it('21. Admin: crea un usuario validando RUN, correo y contraseña antes de enviarlo', async () => {
    sesion('ADMIN');
    const llamadas = mockApi({
      'GET /api/v1/auth/me': { nombreCompleto: 'Usuario ADMIN', rol: 'ADMIN' },
      'GET /api/v1/usuarios': [],
      'POST /api/v1/usuarios': respuesta(201, { id: 10 }),
    });
    montar(<Admin />, { ruta: '/admin', patron: '/admin' });

    fireEvent.click(await screen.findByRole('button', { name: '+ Nuevo usuario' }));
    const escribir = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

    // Primer intento con RUN de dígito verificador incorrecto: no se envía nada
    escribir('RUN', '12.345.678-9');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(screen.getByText('RUN inválido.')).toBeInTheDocument();
    expect(llamadas.some((l) => l.metodo === 'POST')).toBe(false);

    // Corrige los datos y elige el rol PROFESOR
    escribir('RUN', '22.222.222-2');
    escribir('Rol', 'PROFESOR');
    escribir('Nombre', 'Juan');
    escribir('Apellidos', 'Pérez');
    escribir('Correo', 'juan@profesor.duoc.cl');
    escribir('Contraseña', 'clave1');
    escribir('Dirección', 'Calle 2');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('Usuario creado.')).toBeInTheDocument();
    expect(llamadas.find((l) => l.metodo === 'POST').body).toMatchObject({
      run: '222222222', rol: 'PROFESOR', email: 'juan@profesor.duoc.cl', password: 'clave1',
    });
  });

  it('22. Admin: al editar sin escribir contraseña se envía null (se conserva la actual)', async () => {
    sesion('ADMIN');
    const llamadas = mockApi({
      'GET /api/v1/auth/me': { nombreCompleto: 'Usuario ADMIN', rol: 'ADMIN' },
      'GET /api/v1/usuarios': [{
        id: 3, run: '123456785', nombre: 'Eva', apellidos: 'Estudiante', nombreCompleto: 'Eva Estudiante',
        email: 'eva@duoc.cl', rol: 'ESTUDIANTE', direccion: 'Calle 1',
      }],
      'PUT /api/v1/usuarios/3': { id: 3 },
    });
    montar(<Admin />, { ruta: '/admin', patron: '/admin' });

    fireEvent.click(await screen.findByRole('button', { name: 'Editar' }));
    fireEvent.change(screen.getByLabelText('Apellidos'), { target: { value: 'Soto' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('Usuario actualizado.')).toBeInTheDocument();
    expect(llamadas.find((l) => l.metodo === 'PUT').body).toMatchObject({ apellidos: 'Soto', password: null });
  });

  it('23. Gestión de cursos: crea un curso con oferta y stock crítico', async () => {
    sesion('ADMIN');
    const llamadas = mockApi({
      'GET /api/v1/auth/me': { nombreCompleto: 'Usuario ADMIN', rol: 'ADMIN' },
      'GET /api/v1/cursos': CURSOS,
      'GET /api/v1/categorias': [{ id: 1, nombre: 'Tecnología' }],
      'POST /api/v1/cursos': respuesta(201, { codigo: 'CRS010' }),
    });
    montar(<AdminCursos />, { ruta: '/admin/cursos', patron: '/admin/cursos' });

    expect(await screen.findByText('Fundamentos de Programación')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo curso' }));
    const escribir = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
    escribir('Código', 'CRS010');
    escribir('Nombre', 'Python Avanzado');
    escribir('Categoría', 'Tecnología');
    escribir('Duración', '30 horas');
    escribir('Profesor', 'Juan López');
    escribir('Cupos anuales (stock)', '100');
    escribir('Stock crítico (opcional)', '10');
    escribir('Precio (CLP)', '200000');
    escribir('Precio oferta (opcional)', '150000');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('Curso creado.')).toBeInTheDocument();
    expect(llamadas.find((l) => l.metodo === 'POST').body).toMatchObject({
      codigo: 'CRS010', area: 'Tecnología', totalAnual: 100, stockCritico: 10, precio: 200000, precioOferta: 150000,
    });
  });

  it('24. Gestión de cursos: rechaza un precio de oferta mayor o igual al precio normal', async () => {
    sesion('ADMIN');
    const llamadas = mockApi({
      'GET /api/v1/auth/me': { nombreCompleto: 'Usuario ADMIN', rol: 'ADMIN' },
      'GET /api/v1/cursos': CURSOS,
      'GET /api/v1/categorias': [],
    });
    montar(<AdminCursos />, { ruta: '/admin/cursos', patron: '/admin/cursos' });

    // Edita CRS001 (precio 250.000) poniendo una "oferta" más cara
    fireEvent.click((await screen.findAllByRole('button', { name: 'Editar' }))[0]);
    fireEvent.change(screen.getByLabelText('Precio oferta (opcional)'), { target: { value: '300000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(screen.getByText(/precio de oferta debe ser menor/)).toBeInTheDocument();
    expect(llamadas.some((l) => l.metodo === 'PUT')).toBe(false);
  });

  it('25. Gestión de cursos: muestra el 409 del backend al eliminar un curso con ventas', async () => {
    sesion('ADMIN');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    mockApi({
      'GET /api/v1/auth/me': { nombreCompleto: 'Usuario ADMIN', rol: 'ADMIN' },
      'GET /api/v1/cursos': CURSOS,
      'GET /api/v1/categorias': [],
      'DELETE /api/v1/cursos/CRS001': respuesta(409, { status: 409, message: 'El curso tiene ventas registradas' }),
    });
    montar(<AdminCursos />, { ruta: '/admin/cursos', patron: '/admin/cursos' });

    fireEvent.click((await screen.findAllByRole('button', { name: 'Eliminar' }))[0]);

    expect(await screen.findByText('El curso tiene ventas registradas')).toBeInTheDocument();
  });

  it('26. El pie de contacto aparece en todas las páginas con teléfonos para llamar y WhatsApp', async () => {
    mockApi({ 'GET /api/v1/cursos': CURSOS, 'GET /api/v1/categorias': [] });
    // Se monta la app completa en /login para comprobar que el pie no es exclusivo de la portada.
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <CarritoProvider>
            <Rutas />
          </CarritoProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    // El pie queda identificado como información de contacto del sitio para lectores de pantalla.
    const zona = screen.getByRole('contentinfo', { name: '🎓 ¿Tienes dudas? Conversemos' });
    expect(within(zona).getByText('Admisión')).toBeInTheDocument();
    expect(within(zona).getByText('Servicios Académicos')).toBeInTheDocument();

    // Los números se muestran formateados y enlazan a una llamada (tel:).
    const llamada = within(zona).getByRole('link', { name: '(+56) 2 2941 3370' });
    expect(llamada).toHaveAttribute('href', 'tel:+56229413370');
    expect(within(zona).getByRole('link', { name: '600 410 2026' })).toHaveAttribute('href', 'tel:6004102026');

    // WhatsApp abre wa.me en otra pestaña solo con los dígitos.
    const whatsapp = within(zona).getByRole('link', { name: /\+56 9 7314 2265/ });
    expect(whatsapp).toHaveAttribute('href', 'https://wa.me/56973142265');
    expect(whatsapp).toHaveAttribute('target', '_blank');

    expect(within(zona).getByRole('button', { name: 'Contáctanos' })).toHaveAttribute('href', 'mailto:contacto@educapro.cl');
  });
});
