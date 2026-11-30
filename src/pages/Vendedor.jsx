import { useEffect, useState } from 'react';
import { Container, Card, Table, Tabs, Tab, Button, Modal, Badge } from 'react-bootstrap';
import axios from 'axios';

export default function Vendedor() {
  const [cursos, setCursos] = useState([]);
  const [ordenes, setOrdenes] = useState([]);
  const [detalle, setDetalle] = useState(null);

  useEffect(() => {
    axios.get('/api/v1/boletas').then((r) => setOrdenes(r.data)).catch(() => {});
  }, []);

  return (
    <Container className="my-5">
      <h2 className="fw-bold text-dark mb-4">Panel del Vendedor</h2>
      <Card className="shadow-sm border-0 p-4 bg-white">
        <Tabs defaultActiveKey="productos" className="mb-3">
          <Tab eventKey="productos" title="Productos (Cursos)">
            <Table responsive striped hover className="align-middle">
              <thead className="table-primary">
                <tr><th>Código</th><th>Nombre</th><th>Área</th><th>Precio</th><th></th></tr>
              </thead>
              <tbody>
                {cursos.map((c) => (
                  <tr key={c.codigo}>
                    <td className="fw-bold">{c.codigo}</td>
                    <td>{c.nombre}</td>
                    <td>{c.area}</td>
                    <td>${c.precio.toLocaleString('es-CL')}</td>
                    <td>
                      <Button size="sm" variant="outline-primary"
                        onClick={() => setDetalle({ titulo: c.nombre, datos: c })}>
                        Ver detalle
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Tab>

          <Tab eventKey="ordenes" title="Órdenes (Matrículas)">
            <Table responsive striped hover className="align-middle">
              <thead className="table-primary">
                <tr><th>N°</th><th>Estudiante</th><th>Curso</th><th>Total</th><th>Estado</th><th></th></tr>
              </thead>
              <tbody>
                {ordenes.map((o) => (
                  <tr key={o.id}>
                    <td className="fw-bold">{o.id}</td>
                    <td>{o.nombre}</td>
                    <td>{o.curso}</td>
                    <td>${o.total.toLocaleString('es-CL')}</td>
                    <td>
                      <Badge bg={o.pagado ? 'success' : 'warning'} text={o.pagado ? undefined : 'dark'}>
                        {o.pagado ? 'Pagada' : 'Pendiente'}
                      </Badge>
                    </td>
                    <td>
                      <Button size="sm" variant="outline-primary"
                        onClick={() => setDetalle({ titulo: `Orden N° ${o.id}`, datos: o })}>
                        Ver detalle
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Tab>
        </Tabs>
      </Card>

      <Modal show={!!detalle} onHide={() => setDetalle(null)} centered>
        <Modal.Header closeButton><Modal.Title>{detalle?.titulo}</Modal.Title></Modal.Header>
        <Modal.Body>
          {detalle && Object.entries(detalle.datos)
            .filter(([k, v]) => k !== 'img' && !Array.isArray(v))
            .map(([k, v]) => (
              <p key={k} className="mb-1"><strong>{k}:</strong> {String(v)}</p>
            ))}

          {detalle?.datos.detalles && (
            <Table size="sm" className="mt-3">
              <thead>
                <tr><th>Curso</th><th>Cant.</th><th>Precio</th><th>Subtotal</th></tr>
              </thead>
              <tbody>
                {detalle.datos.detalles.map((d) => (
                  <tr key={d.codigo}>
                    <td>{d.codigo} - {d.nombre}</td>
                    <td>{d.cantidad}</td>
                    <td>${d.precioUnitario.toLocaleString('es-CL')}</td>
                    <td>${d.subtotal.toLocaleString('es-CL')}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Modal.Body>
      </Modal>
    </Container>
  );
}