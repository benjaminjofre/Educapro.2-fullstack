import { useState } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const RUTA_POR_ROL = { ADMIN: '/admin', VENDEDOR: '/vendedor', ESTUDIANTE: '/' };

export default function Acceso() {
  const { login, registrar } = useAuth();
  const navigate = useNavigate();
  const [modo, setModo] = useState('login');
  const [form, setForm] = useState({ nombre: '', email: '', password: '' });
  const [error, setError] = useState('');

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const data = modo === 'login'
        ? await login(form.email, form.password)
        : await registrar(form.nombre, form.email, form.password);
      navigate(RUTA_POR_ROL[data.rol] || '/');
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo completar la operación.');
    }
  };

  return (
    <Container className="my-5">
      <Row className="justify-content-center">
        <Col md={6} lg={5}>
          <Card className="shadow-sm border-0 rounded-4 p-4 p-md-5 bg-white">
            <h2 className="h4 fw-bold text-dark text-center mb-4">
              {modo === 'login' ? 'Iniciar Sesión' : 'Registro de Estudiante'}
            </h2>

            {error && <Alert variant="danger" className="py-2 small text-center">{error}</Alert>}

            <Form onSubmit={handleSubmit}>
              {modo === 'registro' && (
                <Form.Group className="mb-3" controlId="accesoNombre">
                  <Form.Label className="fw-semibold">Nombre completo</Form.Label>
                  <Form.Control required name="nombre" value={form.nombre} onChange={handleChange} />
                </Form.Group>
              )}
              <Form.Group className="mb-3" controlId="accesoEmail">
                <Form.Label className="fw-semibold">Correo electrónico</Form.Label>
                <Form.Control required type="email" name="email" value={form.email} onChange={handleChange} />
              </Form.Group>
              <Form.Group className="mb-4" controlId="accesoPassword">
                <Form.Label className="fw-semibold">Contraseña</Form.Label>
                <Form.Control required type="password" minLength={6} name="password"
                  value={form.password} onChange={handleChange} />
              </Form.Group>
              <Button type="submit" variant="primary" size="lg" className="w-100 fw-bold fs-6">
                {modo === 'login' ? 'Ingresar' : 'Crear cuenta'}
              </Button>
            </Form>

            <div className="text-center mt-3">
              <Button variant="link" size="sm"
                onClick={() => { setError(''); setModo(modo === 'login' ? 'registro' : 'login'); }}>
                {modo === 'login' ? '¿Eres estudiante nuevo? Regístrate' : 'Ya tengo cuenta'}
              </Button>
            </div>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}