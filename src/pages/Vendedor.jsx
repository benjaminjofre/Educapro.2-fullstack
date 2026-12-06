import { useEffect, useState } from 'react';
import { Container, Card, Table, Tabs, Tab, Button, Modal, Badge, Alert, Form } from 'react-bootstrap';
import axios from 'axios';
import { EstadoBoleta } from './Pago';
import { clp, mensajeError } from '../utils/validaciones';

const CAMPOS_ORDEN = [
  ['id', 'N°'], ['estado', 'Estado'], ['nombre', 'Cliente'], ['rut', 'RUT'], ['email', 'Correo'],
  ['telefono', 'Teléfono'], ['direccion', 'Dirección'], ['comuna', 'Comuna'], ['region', 'Región'],
  ['indicaciones', 'Indicaciones'], ['motivoRechazo', 'Motivo de rechazo'],
];

export default function Vendedor() {
  const [cursos, setCursos] = useState([]);
  const [stock, setStock] = useState({});
  const [ordenes, setOrdenes] = useState([]);
  const [estado, setEstado] = useState('');
  const [detalle, setDetalle] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    axios.get('/api/v1/cursos')
      .then((r) => setCursos(Array.isArray(r.data) ? r.data : []))
      .catch((err) => setError(mensajeError(err, 'No se pudieron cargar los cursos.')));
    axios.get('/api/v1/cursos/stock')
      .then((r) => setStock(Object.fromEntries((r.data || []).map((s) => [s.codigo, s]))))
      .catch(() => {});
    axios.get('/api/v1/boletas')
      .then((r) => setOrdenes(Array.isArray(r.data) ? r.data : []))
      .catch((err) => setError(mensajeError(err, 'No se pudieron cargar las órdenes.')));
  }, []);

  const verOrden = async (id) => {
    try {
      const { data } = await axios.get(`/api/v1/boletas/${id}`);
      setDetalle({ tipo: 'orden', datos: data });
    } catch (err) {
      setError(mensajeError(err, 'No se pudo obtener la orden.'));
    }
  };

  const criticos = Object.values(stock).filter((s) => s.critico);
  const visibles = estado ? ordenes.filter((o) => o.estado === estado) : ordenes;

  return (
    <Container className="my-5">
      <h2 className="fw-bold text-dark mb-4">Panel del Vendedor</h2>
      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
      {criticos.length > 0 && (
        <Alert variant="warning">
          <strong>Stock crítico:</strong> {criticos.map((s) => `${s.codigo} (${s.disponible} cupos)`).join(', ')}
        </Alert>
      )}
      <Card className="shadow-sm border-0 p-4 bg-white">
        <Tabs defaultActiveKey="productos" className="mb-3">
          <Tab eventKey="productos" title="Productos (Cursos)">
            <Table responsive striped hover className="align-middle">
              <thead className="table-primary">
                <tr><th>Código</th><th>Nombre</th><th>Categoría</th><th>Precio</th><th>Vendidos</th><th>Disponibles</th><th></th></tr>
              </thead>
              <tbody>
                {cursos.map((c) => {
                  const s = stock[c.codigo];
                  return (
                    <tr key={c.codigo}>
                      <td className="fw-bold">{c.codigo}</td>
                      <td>{c.nombre}</td>
                      <td>{c.area}</td>
                      <td>{clp(c.precioVigente ?? c.precio)}{c.enOferta && <Badge bg="danger" className="ms-1">oferta</Badge>}</td>
                      <td>{s ? s.vendidos : '—'}</td>
                      <td>
                        {c.disponible}
                        {s?.critico && <Badge bg="warning" text="dark" className="ms-1">crítico</Badge>}
                      </td>
                      <td>
                        <Button size="sm" variant="outline-primary" onClick={() => setDetalle({ tipo: 'curso', datos: c })}>
                          Ver detalle
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </Tab>

          <Tab eventKey="ordenes" title={`Órdenes (${ordenes.length})`}>
            <Form.Select size="sm" className="mb-3" style={{ maxWidth: 220 }} aria-label="Filtrar por estado"
              value={estado} onChange={(e) => setEstado(e.target.value)}>
              <option value="">Todos los estados</option>
              <option value="PENDIENTE">PENDIENTE</option>
              <option value="PAGADA">PAGADA</option>
              <option value="RECHAZADA">RECHAZADA</option>
            </Form.Select>
            <Table responsive striped hover className="align-middle">
              <thead className="table-primary">
                <tr><th>N°</th><th>Fecha</th><th>Cliente</th><th>Cursos</th><th>Total</th><th>Estado</th><th></th></tr>
              </thead>
              <tbody>
                {visibles.map((o) => (
                  <tr key={o.id}>
                    <td className="fw-bold">{o.id}</td>
                    <td>{o.fecha ? new Date(o.fecha).toLocaleDateString('es-CL') : ''}</td>
                    <td>{o.nombre}</td>
                    <td>{o.detalles.map((d) => d.codigo).join(', ')}</td>
                    <td>{clp(o.total)}</td>
                    <td><EstadoBoleta estado={o.estado} /></td>
                    <td>
                      <Button size="sm" variant="outline-primary" onClick={() => verOrden(o.id)}>Ver detalle</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Tab>
        </Tabs>
      </Card>

      <Modal show={!!detalle} onHide={() => setDetalle(null)} centered size="lg">
        <Modal.Header closeButton>
          <Modal.Title>
            {detalle?.tipo === 'orden' ? `Orden N° ${detalle.datos.id}` : detalle?.datos.nombre}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {detalle?.tipo === 'curso' && (
            <>
              <p className="mb-1"><strong>Código:</strong> {detalle.datos.codigo}</p>
              <p className="mb-1"><strong>Categoría:</strong> {detalle.datos.area}</p>
              <p className="mb-1"><strong>Duración:</strong> {detalle.datos.duracion}</p>
              <p className="mb-1"><strong>Profesor:</strong> {detalle.datos.profesor}</p>
              <p className="mb-1"><strong>Precio:</strong> {clp(detalle.datos.precio)}</p>
              {detalle.datos.enOferta && <p className="mb-1"><strong>Precio oferta:</strong> {clp(detalle.datos.precioOferta)}</p>}
              <p className="mb-1"><strong>Cupos:</strong> {detalle.datos.disponible} de {detalle.datos.totalAnual}</p>
              {detalle.datos.descripcion && <p className="mb-0 text-muted">{detalle.datos.descripcion}</p>}
            </>
          )}
          {detalle?.tipo === 'orden' && (
            <>
              {CAMPOS_ORDEN.filter(([k]) => detalle.datos[k]).map(([k, label]) => (
                <p key={k} className="mb-1"><strong>{label}:</strong> {String(detalle.datos[k])}</p>
              ))}
              <Table size="sm" className="mt-3">
                <thead><tr><th>Curso</th><th>Cant.</th><th>Precio</th><th>Subtotal</th></tr></thead>
                <tbody>
                  {detalle.datos.detalles.map((d) => (
                    <tr key={d.codigo}>
                      <td>{d.codigo} - {d.nombre}</td>
                      <td>{d.cantidad}</td>
                      <td>{clp(d.precioUnitario)}</td>
                      <td>{clp(d.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot><tr><td colSpan={3} className="text-end fw-bold">Total</td><td className="fw-bold">{clp(detalle.datos.total)}</td></tr></tfoot>
              </Table>
            </>
          )}
        </Modal.Body>
      </Modal>
    </Container>
  );
}
