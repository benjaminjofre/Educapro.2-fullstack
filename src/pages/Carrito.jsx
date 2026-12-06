import { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Table, Button, Form, Alert } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useCarrito } from '../carrito/CarritoContext';
import { REGIONES, clp, telefonoValido, mensajeError } from '../utils/validaciones';

const VACIO = {
  nombre: '', apellidos: '', email: '', telefono: '',
  direccion: '', region: '', comuna: '', indicaciones: '',
};

export function validarCheckout(f) {
  const errores = {};
  if (!f.nombre.trim()) errores.nombre = 'Ingresa el nombre.';
  if (!f.apellidos.trim()) errores.apellidos = 'Ingresa los apellidos.';
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) errores.email = 'Ingresa un correo válido.';
  if (f.telefono && !telefonoValido(f.telefono)) errores.telefono = 'Formato +569XXXXXXXX.';
  if (!f.direccion.trim()) errores.direccion = 'Ingresa la dirección.';
  if (!f.region) errores.region = 'Selecciona la región.';
  if (!f.comuna.trim()) errores.comuna = 'Ingresa la comuna.';
  return errores;
}

export default function Carrito() {
  const navigate = useNavigate();
  const { items, cambiarCantidad, quitar, vaciar, total } = useCarrito();
  const [form, setForm] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    axios.get('/api/v1/auth/me')
      .then(({ data }) => {
        if (!data) return;
        setForm((f) => ({
          ...f,
          nombre: f.nombre || data.nombre || '',
          apellidos: f.apellidos || data.apellidos || '',
          email: f.email || data.email || '',
          direccion: f.direccion || data.direccion || '',
          region: f.region || data.region || '',
          comuna: f.comuna || data.comuna || '',
        }));
      })
      .catch(() => {});
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const comprar = async (e) => {
    e.preventDefault();
    setError('');
    const encontrados = validarCheckout(form);
    setErrores(encontrados);
    if (Object.keys(encontrados).length || !items.length) return;
    setEnviando(true);
    try {
      const { data } = await axios.post('/api/v1/boletas', {
        ...form,
        telefono: form.telefono.replace(/\s/g, '') || null,
        indicaciones: form.indicaciones || null,
        items: items.map((i) => ({ codigo: i.codigo, cantidad: i.cantidad })),
      });
      vaciar();
      navigate(`/pago/${data.data.id}`);
    } catch (err) {
      setError(mensajeError(err, 'No se pudo crear la orden.'));
    } finally {
      setEnviando(false);
    }
  };

  const campo = (name, label, md = 6, props = {}) => (
    <Col md={md}>
      <Form.Group controlId={`checkout-${name}`}>
        <Form.Label className="fw-semibold">{label}</Form.Label>
        <Form.Control name={name} value={form[name]} onChange={handleChange} isInvalid={!!errores[name]} {...props} />
        <Form.Control.Feedback type="invalid">{errores[name]}</Form.Control.Feedback>
      </Form.Group>
    </Col>
  );

  if (!items.length) {
    return (
      <Container className="my-5">
        <Card className="shadow-sm border-0 p-5 text-center bg-white">
          <h2 className="h4 fw-bold mb-2">Tu carrito está vacío</h2>
          <p className="text-muted">Agrega cursos desde el catálogo para comprarlos.</p>
          <div><Button as={Link} to="/" variant="primary">Ver cursos</Button></div>
        </Card>
      </Container>
    );
  }

  return (
    <Container className="my-5">
      <h2 className="fw-bold text-dark mb-4">Carrito de compras</h2>
      {error && <Alert variant="danger">{error}</Alert>}
      <Row className="g-4">
        <Col lg={7}>
          <Card className="shadow-sm border-0 p-4 bg-white">
            <Table responsive className="align-middle">
              <thead><tr><th>Curso</th><th>Precio</th><th style={{ width: 110 }}>Cantidad</th><th>Subtotal</th><th></th></tr></thead>
              <tbody>
                {items.map((i) => (
                  <tr key={i.codigo}>
                    <td><strong>{i.codigo}</strong> - {i.nombre}</td>
                    <td>{clp(i.precio)}</td>
                    <td>
                      <Form.Control
                        type="number" min={1} size="sm" value={i.cantidad}
                        aria-label={`Cantidad ${i.codigo}`}
                        onChange={(e) => cambiarCantidad(i.codigo, Number(e.target.value))}
                      />
                    </td>
                    <td>{clp(i.precio * i.cantidad)}</td>
                    <td><Button size="sm" variant="outline-danger" onClick={() => quitar(i.codigo)}>Quitar</Button></td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr><td colSpan={3} className="text-end fw-bold">Total</td><td colSpan={2} className="fw-bold fs-5">{clp(total)}</td></tr>
              </tfoot>
            </Table>
            <div className="d-flex justify-content-between">
              <Button as={Link} to="/" variant="outline-secondary">Seguir comprando</Button>
              <Button variant="outline-danger" onClick={vaciar}>Vaciar carrito</Button>
            </div>
          </Card>
        </Col>
        <Col lg={5}>
          <Card className="shadow-sm border-0 p-4 bg-white">
            <h3 className="h5 fw-bold mb-3">Datos de facturación</h3>
            <Form noValidate onSubmit={comprar}>
              <Row className="g-3">
                {campo('nombre', 'Nombre')}
                {campo('apellidos', 'Apellidos')}
                {campo('email', 'Correo', 12, { type: 'email' })}
                {campo('telefono', 'Teléfono (opcional)', 12, { placeholder: '+56912345678' })}
                {campo('direccion', 'Dirección', 12)}
                <Col md={6}>
                  <Form.Group controlId="checkout-region">
                    <Form.Label className="fw-semibold">Región</Form.Label>
                    <Form.Select name="region" value={form.region} onChange={handleChange} isInvalid={!!errores.region}>
                      <option value="">Selecciona...</option>
                      {REGIONES.map((r) => <option key={r} value={r}>{r}</option>)}
                    </Form.Select>
                    <Form.Control.Feedback type="invalid">{errores.region}</Form.Control.Feedback>
                  </Form.Group>
                </Col>
                {campo('comuna', 'Comuna')}
                {campo('indicaciones', 'Indicaciones (opcional)', 12, { as: 'textarea', rows: 2 })}
              </Row>
              <Button type="submit" variant="success" size="lg" className="w-100 mt-4 fw-semibold" disabled={enviando}>
                Comprar ahora ({clp(total)})
              </Button>
            </Form>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}
