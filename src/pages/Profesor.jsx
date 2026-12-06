import { useCallback, useEffect, useState } from 'react';
import { Container, Card, Table, Form, Button, Badge, Row, Col, Alert, Tabs, Tab } from 'react-bootstrap';
import axios from 'axios';
import { useAuth } from '../auth/AuthContext';
import { notaValida, porcentaje, promedio, mensajeError } from '../utils/validaciones';

const hoy = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function Profesor() {
  const { auth } = useAuth();
  const [cursos, setCursos] = useState([]);
  const [curso, setCurso] = useState('');
  const [estudiantes, setEstudiantes] = useState([]);
  const [calificaciones, setCalificaciones] = useState([]);
  const [nota, setNota] = useState({ estudianteId: '', evaluacion: '', nota: '', fecha: hoy() });
  const [fechaAsistencia, setFechaAsistencia] = useState(hoy());
  const [presentes, setPresentes] = useState({});
  const [aviso, setAviso] = useState(null);

  useEffect(() => {
    const url = auth?.rol === 'PROFESOR' ? '/api/v1/profesor/cursos' : '/api/v1/cursos';
    axios.get(url)
      .then((r) => {
        const lista = Array.isArray(r.data) ? r.data : [];
        setCursos(lista);
        if (lista.length) setCurso(lista[0].codigo);
      })
      .catch((err) => setAviso({ tipo: 'danger', texto: mensajeError(err, 'No se pudieron cargar tus cursos.') }));
  }, [auth?.rol]);

  const cargarCurso = useCallback(async (codigo) => {
    if (!codigo) return;
    try {
      const [e, c] = await Promise.all([
        axios.get(`/api/v1/cursos/${codigo}/estudiantes`),
        axios.get(`/api/v1/cursos/${codigo}/calificaciones`),
      ]);
      setEstudiantes(e.data || []);
      setCalificaciones(c.data || []);
      setPresentes(Object.fromEntries((e.data || []).map((x) => [x.id, true])));
    } catch (err) {
      setAviso({ tipo: 'danger', texto: mensajeError(err, 'No se pudo cargar el curso.') });
    }
  }, []);

  useEffect(() => { cargarCurso(curso); }, [curso, cargarCurso]);

  const registrarNota = async (e) => {
    e.preventDefault();
    if (!nota.estudianteId || !nota.evaluacion.trim() || !notaValida(nota.nota)) {
      setAviso({ tipo: 'warning', texto: 'Completa estudiante, evaluación y una nota entre 1.0 y 7.0.' });
      return;
    }
    try {
      await axios.post('/api/v1/calificaciones', {
        cursoCodigo: curso,
        estudianteId: Number(nota.estudianteId),
        evaluacion: nota.evaluacion.trim(),
        nota: Number(nota.nota),
        fecha: nota.fecha || null,
      });
      setNota({ ...nota, evaluacion: '', nota: '' });
      setAviso({ tipo: 'success', texto: 'Calificación registrada.' });
      cargarCurso(curso);
    } catch (err) {
      setAviso({ tipo: 'danger', texto: mensajeError(err, 'No se pudo registrar la calificación.') });
    }
  };

  const eliminarNota = async (c) => {
    if (!window.confirm(`¿Eliminar la nota "${c.evaluacion}" de ${c.estudianteNombre}?`)) return;
    try {
      await axios.delete(`/api/v1/calificaciones/${c.id}`);
      setAviso({ tipo: 'success', texto: 'Calificación eliminada.' });
      cargarCurso(curso);
    } catch (err) {
      setAviso({ tipo: 'danger', texto: mensajeError(err, 'No se pudo eliminar la calificación.') });
    }
  };

  const guardarAsistencia = async () => {
    try {
      await axios.post('/api/v1/asistencias', {
        cursoCodigo: curso,
        fecha: fechaAsistencia,
        registros: estudiantes.map((x) => ({ estudianteId: x.id, presente: !!presentes[x.id] })),
      });
      setAviso({ tipo: 'success', texto: `Asistencia del ${fechaAsistencia} guardada.` });
      cargarCurso(curso);
    } catch (err) {
      setAviso({ tipo: 'danger', texto: mensajeError(err, 'No se pudo guardar la asistencia.') });
    }
  };

  return (
    <Container className="my-5">
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div>
          <h1 className="h2 fw-bold text-dark mb-1">Portal del Docente</h1>
          <p className="text-muted mb-0">Gestión digital de notas y asistencia de las asignaturas asignadas.</p>
        </div>
        <div className="bg-white p-3 rounded shadow-sm border">
          <Form.Label htmlFor="cursoDocente" className="fw-bold mb-1">Curso:</Form.Label>
          <Form.Select id="cursoDocente" value={curso} onChange={(e) => setCurso(e.target.value)} className="fw-semibold text-primary">
            {cursos.length === 0 && <option value="">Sin cursos asignados</option>}
            {cursos.map((c) => <option key={c.codigo} value={c.codigo}>{c.codigo} - {c.nombre}</option>)}
          </Form.Select>
        </div>
      </div>

      {aviso && <Alert variant={aviso.tipo} dismissible onClose={() => setAviso(null)}>{aviso.texto}</Alert>}

      <Card className="shadow-sm border-0 rounded-3 p-4 bg-white">
        <Tabs defaultActiveKey="estudiantes" className="mb-3">
          <Tab eventKey="estudiantes" title={`Estudiantes (${estudiantes.length})`}>
            <Table responsive hover className="align-middle">
              <thead className="table-light">
                <tr><th>RUN</th><th>Nombre</th><th>Correo</th><th>Promedio</th><th>Asistencia</th></tr>
              </thead>
              <tbody>
                {estudiantes.map((x) => (
                  <tr key={x.id}>
                    <td className="text-secondary">{x.run}</td>
                    <td className="fw-bold">{x.nombre}</td>
                    <td>{x.email}</td>
                    <td><Badge bg={x.promedio == null ? 'secondary' : x.promedio >= 4 ? 'success' : 'danger'}>{promedio(x.promedio)}</Badge></td>
                    <td>{porcentaje(x.porcentajeAsistencia)}</td>
                  </tr>
                ))}
                {estudiantes.length === 0 && (
                  <tr><td colSpan={5} className="text-muted">Aún no hay estudiantes matriculados con pago aprobado.</td></tr>
                )}
              </tbody>
            </Table>
          </Tab>

          <Tab eventKey="notas" title="Calificaciones">
            <Form onSubmit={registrarNota} className="mb-4">
              <Row className="g-2 align-items-end">
                <Col md={4}>
                  <Form.Label htmlFor="notaEstudiante" className="small fw-semibold">Estudiante</Form.Label>
                  <Form.Select id="notaEstudiante" value={nota.estudianteId} onChange={(e) => setNota({ ...nota, estudianteId: e.target.value })}>
                    <option value="">Selecciona...</option>
                    {estudiantes.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
                  </Form.Select>
                </Col>
                <Col md={3}>
                  <Form.Label htmlFor="notaEvaluacion" className="small fw-semibold">Evaluación</Form.Label>
                  <Form.Control id="notaEvaluacion" maxLength={100} value={nota.evaluacion} onChange={(e) => setNota({ ...nota, evaluacion: e.target.value })} />
                </Col>
                <Col md={2}>
                  <Form.Label htmlFor="notaValor" className="small fw-semibold">Nota</Form.Label>
                  <Form.Control id="notaValor" type="number" step="0.1" min="1" max="7" value={nota.nota} onChange={(e) => setNota({ ...nota, nota: e.target.value })} />
                </Col>
                <Col md={2}>
                  <Form.Label htmlFor="notaFecha" className="small fw-semibold">Fecha</Form.Label>
                  <Form.Control id="notaFecha" type="date" max={hoy()} value={nota.fecha} onChange={(e) => setNota({ ...nota, fecha: e.target.value })} />
                </Col>
                <Col md={1}><Button type="submit" className="w-100">+</Button></Col>
              </Row>
            </Form>
            <Table responsive size="sm" className="align-middle">
              <thead><tr><th>Estudiante</th><th>Evaluación</th><th>Nota</th><th>Fecha</th><th></th></tr></thead>
              <tbody>
                {calificaciones.map((c) => (
                  <tr key={c.id}>
                    <td>{c.estudianteNombre}</td>
                    <td>{c.evaluacion}</td>
                    <td className={c.nota >= 4 ? 'text-success fw-bold' : 'text-danger fw-bold'}>{promedio(c.nota)}</td>
                    <td>{c.fecha}</td>
                    <td className="text-end">
                      <Button size="sm" variant="outline-danger" onClick={() => eliminarNota(c)}>Eliminar</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Tab>

          <Tab eventKey="asistencia" title="Asistencia">
            <div className="d-flex gap-3 align-items-end mb-3">
              <div>
                <Form.Label htmlFor="fechaAsistencia" className="small fw-semibold">Fecha de la clase</Form.Label>
                <Form.Control id="fechaAsistencia" type="date" max={hoy()} value={fechaAsistencia} onChange={(e) => setFechaAsistencia(e.target.value)} />
              </div>
              <Button variant="primary" onClick={guardarAsistencia} disabled={!estudiantes.length}>Guardar asistencia</Button>
            </div>
            <Table responsive size="sm">
              <thead><tr><th>Estudiante</th><th>Presente</th></tr></thead>
              <tbody>
                {estudiantes.map((x) => (
                  <tr key={x.id}>
                    <td>{x.nombre}</td>
                    <td>
                      <Form.Check
                        type="switch"
                        id={`presente-${x.id}`}
                        aria-label={`Presente ${x.nombre}`}
                        checked={!!presentes[x.id]}
                        onChange={(e) => setPresentes({ ...presentes, [x.id]: e.target.checked })}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Tab>
        </Tabs>
      </Card>
    </Container>
  );
}
