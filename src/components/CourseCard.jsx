import { Card, Button, Badge } from 'react-bootstrap';
import { clp } from '../utils/validaciones';

export default function CourseCard({
  codigo, nombre, area, duracion, precio, cupos, onSelect,
  descripcion, profesor, img, precioOferta, enOferta, onAgregar,
}) {
  const agotado = cupos !== undefined && cupos !== null && cupos <= 0;
  const conOferta = enOferta && precioOferta !== null && precioOferta !== undefined;

  return (
    <Card className="h-100 shadow-sm border-0" data-testid="course-card">
      {img && (
        <Card.Img variant="top" src={img} alt={nombre} style={{ height: '200px', objectFit: 'cover' }} />
      )}
      <Card.Body className="d-flex flex-column">
        <div>
          <div className="d-flex gap-2 mb-2">
            <Badge bg="info" text="dark">{area}</Badge>
            {conOferta && <Badge bg="danger">Oferta</Badge>}
            {agotado && <Badge bg="secondary">Sin cupos</Badge>}
          </div>
          <Card.Title className="h5 text-dark fw-bold">{codigo} - {nombre}</Card.Title>
          {descripcion && <Card.Text className="small text-muted">{descripcion}</Card.Text>}
          <Card.Text className="text-muted mb-1">Duración: {duracion}</Card.Text>
          {profesor && <Card.Text className="text-primary fw-semibold mb-1">Profesor: {profesor}</Card.Text>}
          <Card.Text className="text-dark fw-semibold mb-3">Cupos disponibles: {cupos}</Card.Text>
        </div>
        <div className="mt-auto pt-3 border-top">
          <div className="mb-2">
            {conOferta ? (
              <>
                <span className="text-muted text-decoration-line-through me-2">{clp(precio)}</span>
                <span className="fs-5 fw-bold text-danger">{clp(precioOferta)} CLP</span>
              </>
            ) : (
              <span className="fs-5 fw-bold text-dark">{clp(precio)} CLP</span>
            )}
          </div>
          <div className="d-flex gap-2">
            <Button variant="primary" disabled={agotado} onClick={() => onSelect(codigo)}>
              Matricularse
            </Button>
            {onAgregar && (
              <Button variant="outline-primary" disabled={agotado} onClick={() => onAgregar(codigo)}>
                Agregar al carrito
              </Button>
            )}
          </div>
        </div>
      </Card.Body>
    </Card>
  );
}
