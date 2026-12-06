import { useState } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import {
  REGIONES, normalizarRun, runValido, correoValido, claveValida, mensajeError,
} from '../utils/validaciones';

export const RUTA_POR_ROL = {
  ADMIN: '/admin',
  VENDEDOR: '/vendedor',
  ESTUDIANTE: '/',
  PROFESOR: '/profesor',
  COORDINADOR: '/coordinador',
  DIRECTOR: '/director',
};

const VACIO = {
  run: '', nombre: '', apellidos: '', email: '', password: '', confirmar: '',
  fechaNacimiento: '', region: '', comuna: '', direccion: '',
};

export function validarRegistro(f) {
  const errores = {};
  if (!runValido(f.run)) errores.run = 'RUN inválido: revisa el dígito verificador (ej: 123456785).';
  if (!f.nombre.trim()) errores.nombre = 'Ingresa tu nombre.';
  if (!f.apellidos.trim()) errores.apellidos = 'Ingresa tus apellidos.';
  if (!correoValido(f.email)) errores.email = 'Solo se permiten correos @duoc.cl, @profesor.duoc.cl y @gmail.com.';
  if (!claveValida(f.password)) errores.password = 'La contraseña debe tener entre 4 y 10 caracteres.';
  if (f.password !== f.confirmar) errores.confirmar = 'Las contraseñas no coinciden.';
  if (f.fechaNacimiento && new Date(f.fechaNacimiento) >= new Date()) {
    errores.fechaNacimiento = 'La fecha de nacimiento debe ser anterior a hoy.';
  }
  if (!f.direccion.trim()) errores.direccion = 'Ingresa tu dirección.';
  return errores;
}

export default function Acceso() {
  const { login, registrar } = useAuth();
  const navigate = useNavigate();
  const [modo, setModo] = useState('login');
  const [form, setForm] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (modo === 'registro') {
      const encontrados = validarRegistro(form);
      setErrores(encontrados);
      if (Object.keys(encontrados).length) return;
    }
    setEnviando(true);
    try {
      const data = modo === 'login'
        ? await login(form.email.trim(), form.password)
        : await registrar({
          run: normalizarRun(form.run),
          nombre: form.nombre.trim(),
          apellidos: form.apellidos.trim(),
          email: form.email.trim(),
          password: form.password,
          fechaNacimiento: form.fechaNacimiento || null,
          region: form.region || null,
          comuna: form.comuna.trim() || null,
          direccion: form.direccion.trim(),
        });
      navigate(RUTA_POR_ROL[data.rol] || '/');
    } catch (err) {
      setError(mensajeError(err, 'No se pudo completar la operación.'));
    } finally {
      setEnviando(false);
    }
  };

  const cambiarModo = () => {
    setError('');
    setErrores({});
    setForm(VACIO);
    setModo(modo === 'login' ? 'registro' : 'login');
  };

  const campo = (name, label, props = {}) => (
    <Form.Group className="mb-3" controlId={`acceso-${name}`}>
      <Form.Label className="fw-semibold">{label}</Form.Label>
      <Form.Control name={name} value={form[name]} onChange={handleChange} isInvalid={!!errores[name]} {...props} />
      <Form.Control.Feedback type="invalid">{errores[name]}</Form.Control.Feedback>
    </Form.Group>
  );

  return (
    <Container className="my-5">
      <Row className="justify-content-center">
        <Col md={modo === 'login' ? 6 : 10} lg={modo === 'login' ? 5 : 8}>
          <Card className="shadow-sm border-0 rounded-4 p-4 p-md-5 bg-white">
            <h2 className="h4 fw-bold text-dark text-center mb-4">
              {modo === 'login' ? 'Iniciar Sesión' : 'Registro de Estudiante'}
            </h2>

            {error && <Alert variant="danger" className="py-2 small text-center">{error}</Alert>}

            <Form noValidate onSubmit={handleSubmit}>
              {modo === 'registro' ? (
                <Row>
                  <Col md={6}>{campo('run', 'RUN (sin puntos ni guion)', { placeholder: '123456785', maxLength: 12 })}</Col>
                  <Col md={6}>{campo('fechaNacimiento', 'Fecha de nacimiento', { type: 'date' })}</Col>
                  <Col md={6}>{campo('nombre', 'Nombre', { maxLength: 50 })}</Col>
                  <Col md={6}>{campo('apellidos', 'Apellidos', { maxLength: 100 })}</Col>
                  <Col md={12}>{campo('email', 'Correo electrónico', { type: 'email', placeholder: 'nombre@duoc.cl', maxLength: 100 })}</Col>
                  <Col md={6}>{campo('password', 'Contraseña', { type: 'password', maxLength: 10 })}</Col>
                  <Col md={6}>{campo('confirmar', 'Confirmar contraseña', { type: 'password', maxLength: 10 })}</Col>
                  <Col md={6}>
                    <Form.Group className="mb-3" controlId="acceso-region">
                      <Form.Label className="fw-semibold">Región</Form.Label>
                      <Form.Select name="region" value={form.region} onChange={handleChange}>
                        <option value="">Selecciona una región...</option>
                        {REGIONES.map((r) => <option key={r} value={r}>{r}</option>)}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={6}>{campo('comuna', 'Comuna', { maxLength: 100 })}</Col>
                  <Col md={12}>{campo('direccion', 'Dirección', { maxLength: 300 })}</Col>
                </Row>
              ) : (
                <>
                  {campo('email', 'Correo electrónico', { type: 'email', required: true })}
                  {campo('password', 'Contraseña', { type: 'password', required: true })}
                </>
              )}
              <Button type="submit" variant="primary" size="lg" className="w-100 fw-bold fs-6 mt-2" disabled={enviando}>
                {modo === 'login' ? 'Ingresar' : 'Crear cuenta'}
              </Button>
            </Form>

            <div className="text-center mt-3">
              <Button variant="link" size="sm" onClick={cambiarModo}>
                {modo === 'login' ? '¿Eres estudiante nuevo? Regístrate' : 'Ya tengo cuenta'}
              </Button>
            </div>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}
