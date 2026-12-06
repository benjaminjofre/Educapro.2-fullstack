import { useCallback, useEffect, useState } from 'react';
import { Container, Card, Form, Button, Table, Badge, Row, Col, Alert } from 'react-bootstrap';
import axios from 'axios';
import { mensajeError } from '../utils/validaciones';

export default function Coordinador() {
  const [cursos, setCursos] = useState([]);
  const [profesores, setProfesores] = useState([]);
  const [cursoSeleccionado, setCursoSeleccionado] = useState('');
  const [profesorSeleccionado, setProfesorSeleccionado] = useState('');
  const [aviso, setAviso] = useState(null);

  const cargarCursos = useCallback(() => axios.get('/api/v1/cursos')
    .then((r) => setCursos(Array.isArray(r.data) ? r.data : []))
    .catch((err) => setAviso({ tipo: 'danger', texto: mensajeError(err, 'No se pudieron cargar los cursos.') })), []);

  useEffect(() => {
    cargarCursos();
    axios.get('/api/v1/profesores')
      .then((r) => setProfesores(Array.isArray(r.data) ? r.data : []))
      .catch((err) => setAviso({ tipo: 'danger', texto: mensajeError(err, 'No se pudieron cargar los profesores.') }));
  }, [cargarCursos]);

  const handleAsignar = async (e) => {
    e.preventDefault();
    if (!cursoSeleccionado || !profesorSeleccionado) {
      setAviso({ tipo: 'warning', texto: 'Selecciona un curso y un profesor.' });
      return;
    }
    try {
      const { data } = await axios.put(`/api/v1/cursos/${cursoSeleccionado}/profesor`, {
        profesorId: Number(profesorSeleccionado),
      });
      setAviso({ tipo: 'success', texto: `Profesor/a ${data.profesor} asignado/a a ${data.nombre}.` });
      cargarCursos();
    } catch (err) {
      setAviso({ tipo: 'danger', texto: mensajeError(err, 'No se pudo asignar el profesor.') });
    }
  };

  const sinProfesor = cursos.filter((c) => !c.profesorId).length;

  return (
    <Container className="my-5">
      <h2 className="fw-bold text-dark mb-4">Panel de Control - Coordinador Académico</h2>

      <Card className="shadow-sm border-0 rounded-3 p-4 mb-4 bg-white">
        <h3 className="h5 fw-bold text-primary mb-3">Asignación de Profesores a Cursos</h3>

        {aviso && <Alert variant={aviso.tipo} dismissible onClose={() => setAviso(null)}>{aviso.texto}</Alert>}

        <Form onSubmit={handleAsignar}>
          <Row className="g-3 align-items-end">
            <Col md={5}>
              <Form.Group controlId="selectCurso">
                <Form.Label className="fw-semibold">Curso:</Form.Label>
                <Form.Select value={cursoSeleccionado} onChange={(e) => setCursoSeleccionado(e.target.value)}>
                  <option value="">Selecciona un curso...</option>
                  {cursos.map((c) => <option key={c.codigo} value={c.codigo}>{c.codigo} - {c.nombre}</option>)}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={5}>
              <Form.Group controlId="selectProfesor">
                <Form.Label className="fw-semibold">Profesor:</Form.Label>
                <Form.Select value={profesorSeleccionado} onChange={(e) => setProfesorSeleccionado(e.target.value)}>
                  <option value="">Selecciona un profesor...</option>
                  {profesores.map((p) => <option key={p.id} value={p.id}>{p.nombreCompleto} ({p.email})</option>)}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={2}>
              <Button type="submit" variant="primary" className="w-100 fw-semibold">Asignar Profesor</Button>
            </Col>
          </Row>
        </Form>
      </Card>

      <Card className="shadow-sm border-0 rounded-3 p-4 bg-white">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h3 className="h5 fw-bold text-dark m-0">Programación Académica de Cursos</h3>
          {sinProfesor > 0 && <Badge bg="warning" text="dark">{sinProfesor} curso(s) sin profesor con cuenta</Badge>}
        </div>
        <Table responsive striped hover className="align-middle">
          <thead className="table-primary">
            <tr><th>Código</th><th>Curso</th><th>Área</th><th>Cupos sección</th><th>Disponibles</th><th>Profesor Asignado</th></tr>
          </thead>
          <tbody>
            {cursos.map((c) => (
              <tr key={c.codigo}>
                <td className="fw-bold">{c.codigo}</td>
                <td>{c.nombre}</td>
                <td>{c.area}</td>
                <td><Badge bg="secondary">{c.cuposSeccion} alumnos</Badge></td>
                <td>{c.disponible}</td>
                <td className="fw-semibold text-primary">
                  {c.profesor}{!c.profesorId && <Badge bg="light" text="dark" className="ms-2">sin cuenta</Badge>}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </Container>
  );
}
