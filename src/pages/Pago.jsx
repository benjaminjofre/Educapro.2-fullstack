import { useCallback, useEffect, useState } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert, Table, Badge } from 'react-bootstrap';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { clp, mensajeError } from '../utils/validaciones';

const COLOR_ESTADO = { PAGADA: 'success', PENDIENTE: 'warning', RECHAZADA: 'danger' };

export function EstadoBoleta({ estado }) {
  return (
    <Badge bg={COLOR_ESTADO[estado] || 'secondary'} text={estado === 'PENDIENTE' ? 'dark' : undefined}>
      {estado}
    </Badge>
  );
}

export default function Pago() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [boletas, setBoletas] = useState([]);
  const [tarjeta, setTarjeta] = useState({ numero: '', expiracion: '', cvc: '' });
  const [validated, setValidated] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState('');
  const [procesando, setProcesando] = useState(false);

  const cargar = useCallback(() => axios.get('/api/v1/boletas/mias')
    .then((r) => setBoletas(Array.isArray(r.data) ? r.data : []))
    .catch((err) => setError(mensajeError(err, 'No se pudo cargar el historial de compras.'))), []);

  useEffect(() => { cargar(); }, [cargar]);

  const boleta = id
    ? boletas.find((b) => String(b.id) === String(id))
    : boletas.find((b) => b.estado === 'PENDIENTE');

  const handleChange = (e) => setTarjeta({ ...tarjeta, [e.target.name]: e.target.value });

  const pagar = async (e) => {
    e.preventDefault();
    if (e.currentTarget.checkValidity() === false) {
      setValidated(true);
      return;
    }
    setProcesando(true);
    setError('');
    try {
      const { data } = await axios.post(`/api/v1/boletas/${boleta.id}/pagar`);
      setResultado({ ok: data.data.pagado, mensaje: data.message, boleta: data.data });
      await cargar();
    } catch (err) {
      setError(mensajeError(err, 'No se pudo procesar el pago.'));
    } finally {
      setProcesando(false);
    }
  };

  return (
    <Container className="my-5">
      <Row className="g-4">
        <Col lg={6}>
          <Card className="shadow-sm border-0 rounded-3 p-4 bg-white h-100">
            <h1 className="h3 fw-bold text-primary mb-3">Pasarela de Pago Simulado</h1>

            {error && <Alert variant="danger">{error}</Alert>}

            {resultado && (
              <Alert variant={resultado.ok ? 'success' : 'danger'}>
                <h5 className="fw-bold mb-1">{resultado.ok ? '¡Pago realizado con éxito!' : 'No se pudo realizar el pago'}</h5>
                <p className="mb-1">Orden N° {resultado.boleta.id} · Total {clp(resultado.boleta.total)}</p>
                {!resultado.ok && resultado.boleta.motivoRechazo && (
                  <p className="mb-1 small">Motivo: {resultado.boleta.motivoRechazo}</p>
                )}
                <div className="d-flex gap-2 mt-2">
                  {resultado.ok
                    ? <Button size="sm" variant="success" onClick={() => navigate('/estudiante')}>Ir a mi portal</Button>
                    : <Button size="sm" variant="outline-danger" as={Link} to="/carrito">Volver al carrito</Button>}
                </div>
              </Alert>
            )}

            {!resultado && !boleta && (
              <Alert variant="warning">
                <strong>No hay órdenes pendientes de pago.</strong> Inscríbete o agrega cursos al carrito.
                <div className="mt-3 d-flex gap-2">
                  <Button as={Link} to="/contacto" variant="primary" size="sm">Ir a Inscripción</Button>
                  <Button as={Link} to="/" variant="outline-primary" size="sm">Ver catálogo</Button>
                </div>
              </Alert>
            )}

            {!resultado && boleta && boleta.estado !== 'PENDIENTE' && (
              <Alert variant="info">La orden N° {boleta.id} está <EstadoBoleta estado={boleta.estado} />.</Alert>
            )}

            {!resultado && boleta && boleta.estado === 'PENDIENTE' && (
              <>
                <Alert variant="info" className="mb-4">
                  <h5 className="fw-bold mb-2">Resumen de la Orden N° {boleta.id}</h5>
                  <p className="mb-1"><strong>Estudiante:</strong> {boleta.nombre}</p>
                  {boleta.rut && <p className="mb-1"><strong>RUT:</strong> {boleta.rut}</p>}
                  {boleta.detalles.map((d) => (
                    <p key={d.codigo} className="mb-0">{d.codigo} - {d.nombre} × {d.cantidad}: {clp(d.subtotal)}</p>
                  ))}
                  <p className="mb-0 mt-2 fs-5 fw-bold">Total: {clp(boleta.total)}</p>
                </Alert>

                <Form noValidate validated={validated} onSubmit={pagar}>
                  <Form.Group className="mb-3" controlId="txtTarjeta">
                    <Form.Label className="fw-semibold">Número de Tarjeta (Simulación)</Form.Label>
                    <Form.Control required pattern="[0-9 ]{13,19}" name="numero" placeholder="4500 0000 0000 0000"
                      value={tarjeta.numero} onChange={handleChange} />
                    <Form.Control.Feedback type="invalid">Ingresa un número de tarjeta.</Form.Control.Feedback>
                  </Form.Group>
                  <Row className="g-3 mb-4">
                    <Col xs={6}>
                      <Form.Group controlId="txtExpiracion">
                        <Form.Label className="fw-semibold">MM/AA</Form.Label>
                        <Form.Control required pattern="(0[1-9]|1[0-2])/[0-9]{2}" name="expiracion" placeholder="12/28"
                          value={tarjeta.expiracion} onChange={handleChange} />
                        <Form.Control.Feedback type="invalid">Ingresa fecha.</Form.Control.Feedback>
                      </Form.Group>
                    </Col>
                    <Col xs={6}>
                      <Form.Group controlId="txtCvc">
                        <Form.Label className="fw-semibold">CVC</Form.Label>
                        <Form.Control required type="password" pattern="[0-9]{3}" maxLength={3} name="cvc" placeholder="123"
                          value={tarjeta.cvc} onChange={handleChange} />
                        <Form.Control.Feedback type="invalid">Ingresa CVC.</Form.Control.Feedback>
                      </Form.Group>
                    </Col>
                  </Row>
                  <Button type="submit" variant="success" size="lg" className="w-100 fw-semibold" disabled={procesando}>
                    Confirmar Pago ({clp(boleta.total)})
                  </Button>
                </Form>
              </>
            )}
          </Card>
        </Col>

        <Col lg={6}>
          <Card className="shadow-sm border-0 rounded-3 p-4 bg-white h-100">
            <h2 className="h5 fw-bold mb-3">Historial de compras</h2>
            {boletas.length === 0 ? (
              <p className="text-muted small mb-0">Aún no tienes órdenes.</p>
            ) : (
              <Table size="sm" responsive className="align-middle">
                <thead><tr><th>N°</th><th>Fecha</th><th>Cursos</th><th>Total</th><th>Estado</th></tr></thead>
                <tbody>
                  {boletas.map((b) => (
                    <tr key={b.id}>
                      <td>
                        {b.estado === 'PENDIENTE' ? <Link to={`/pago/${b.id}`}>{b.id}</Link> : b.id}
                      </td>
                      <td>{b.fecha ? new Date(b.fecha).toLocaleDateString('es-CL') : ''}</td>
                      <td>{b.detalles.map((d) => d.codigo).join(', ')}</td>
                      <td>{clp(b.total)}</td>
                      <td><EstadoBoleta estado={b.estado} /></td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        </Col>
      </Row>
    </Container>
  );
}
