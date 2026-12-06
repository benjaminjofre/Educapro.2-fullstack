import { useEffect, useState } from 'react';
import { Container, Card, Button, Badge, ProgressBar, Row, Col, Table, Alert, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../auth/AuthContext';
import { porcentaje, promedio, mensajeError } from '../utils/validaciones';

export default function Estudiante() {
  const { auth } = useAuth();
  const [cursos, setCursos] = useState([]);
  const [notas, setNotas] = useState([]);
  const [asistencias, setAsistencias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      axios.get('/api/v1/estudiante/cursos'),
      axios.get('/api/v1/estudiante/calificaciones'),
      axios.get('/api/v1/estudiante/asistencias'),
    ])
      .then(([c, n, a]) => {
        setCursos(c.data || []);
        setNotas(n.data || []);
        setAsistencias(a.data || []);
      })
      .catch((err) => setError(mensajeError(err, 'No se pudo cargar tu información académica.')))
      .finally(() => setCargando(false));
  }, []);

  if (cargando) return <Container className="my-5 text-center"><Spinner animation="border" /></Container>;

  if (error) return <Container className="my-5"><Alert variant="danger">{error}</Alert></Container>;

  if (!cursos.length) {
    return (
      <Container className="my-5">
        <Card className="shadow-sm border-0 rounded-3 p-5 text-center bg-white">
          <h2 className="h4 fw-bold text-dark mb-2">No tienes cursos activos</h2>
          <p className="text-muted mb-4">Tus cursos aparecen aquí cuando el pago de la matrícula queda aprobado.</p>
          <div className="d-flex gap-2 justify-content-center">
            <Button as={Link} to="/contacto" variant="primary" size="lg" className="fw-semibold px-4">
              Inscribirme a un Curso
            </Button>
            <Button as={Link} to="/pago" variant="outline-primary" size="lg">Ver mis pagos</Button>
          </div>
        </Card>
      </Container>
    );
  }

  return (
    <Container className="my-5">
      <Card className="shadow-sm border-0 rounded-3 p-4 mb-4 bg-white">
        <h1 className="h3 fw-bold text-dark mb-1">Bienvenido(a), {auth?.nombre}</h1>
        <p className="text-muted mb-0">
          {auth?.email} | Estado: <Badge bg="success">Matriculado / En Curso</Badge>
        </p>
      </Card>

      <Row className="g-4 mb-4">
        {cursos.map((c) => (
          <Col md={6} key={c.cursoCodigo}>
            <Card className="shadow-sm border-0 rounded-3 p-4 bg-white h-100" data-testid="curso-estudiante">
              <h2 className="h5 text-primary fw-bold mb-1">{c.cursoCodigo} - {c.cursoNombre}</h2>
              <p className="text-muted small mb-3">Profesor: {c.profesor || 'Por asignar'}</p>
              <p className="mb-1">
                Promedio: <strong>{promedio(c.promedio)}</strong>{' '}
                {c.aprobado === true && <Badge bg="success">Aprobado</Badge>}
                {c.aprobado === false && <Badge bg="danger">Reprobado</Badge>}
                {c.aprobado == null && <Badge bg="secondary">Sin notas</Badge>}
              </p>
              <p className="mb-2">Asistencia: <strong>{porcentaje(c.porcentajeAsistencia)}</strong> ({c.clasesRegistradas} clases)</p>
              <ProgressBar
                now={c.porcentajeAsistencia || 0}
                variant={(c.porcentajeAsistencia || 0) >= 75 ? 'success' : 'warning'}
                style={{ height: '12px' }}
              />
            </Card>
          </Col>
        ))}
      </Row>

      <Row className="g-4">
        <Col lg={6}>
          <Card className="shadow-sm border-0 rounded-3 p-4 bg-white h-100">
            <h3 className="h5 fw-bold text-dark mb-3">Mis Calificaciones</h3>
            {notas.length === 0 ? (
              <p className="text-muted small">Aún no hay evaluaciones registradas.</p>
            ) : (
              <Table size="sm" responsive>
                <thead><tr><th>Curso</th><th>Evaluación</th><th>Nota</th><th>Fecha</th></tr></thead>
                <tbody>
                  {notas.map((n) => (
                    <tr key={n.id}>
                      <td>{n.cursoCodigo}</td>
                      <td>{n.evaluacion}</td>
                      <td className={n.nota >= 4 ? 'text-success fw-bold' : 'text-danger fw-bold'}>{promedio(n.nota)}</td>
                      <td>{n.fecha}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        </Col>
        <Col lg={6}>
          <Card className="shadow-sm border-0 rounded-3 p-4 bg-white h-100">
            <h3 className="h5 fw-bold text-dark mb-3">Asistencia Registrada</h3>
            {asistencias.length === 0 ? (
              <p className="text-muted small">Las clases inician próximamente.</p>
            ) : (
              <Table size="sm" responsive>
                <thead><tr><th>Curso</th><th>Fecha</th><th>Estado</th></tr></thead>
                <tbody>
                  {asistencias.map((a) => (
                    <tr key={a.id}>
                      <td>{a.cursoCodigo}</td>
                      <td>{a.fecha}</td>
                      <td>{a.presente ? <Badge bg="success">Presente</Badge> : <Badge bg="danger">Ausente</Badge>}</td>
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
