import { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Table, Badge, Button, Alert, Spinner } from 'react-bootstrap';
import * as XLSX from 'xlsx';
import axios from 'axios';
import { porcentaje, promedio, mensajeError } from '../utils/validaciones';

export function estadoCurso(c) {
  if (!c.inscritos) return { texto: 'Sin matrículas', variant: 'secondary' };
  if (c.porcentajeAprobacion == null) return { texto: 'Sin notas', variant: 'info' };
  if (c.porcentajeAprobacion >= 90) return { texto: 'Excelente', variant: 'primary' };
  if (c.porcentajeAprobacion >= 70) return { texto: 'Óptimo', variant: 'success' };
  return { texto: 'En riesgo', variant: 'danger' };
}

function Indicador({ titulo, valor, color = 'text-dark' }) {
  return (
    <Col md={4} lg>
      <Card className="shadow-sm border-0 text-center p-3 h-100 bg-white">
        <Card.Body className="d-flex flex-column justify-content-center">
          <Card.Title className="h6 text-muted mb-3">{titulo}</Card.Title>
          <p className={`display-6 fw-bold mb-0 ${color}`}>{valor}</p>
        </Card.Body>
      </Card>
    </Col>
  );
}

export default function Director() {
  const [reporte, setReporte] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    axios.get('/api/v1/reportes/academico')
      .then((r) => setReporte(r.data))
      .catch((err) => setError(mensajeError(err, 'No se pudo obtener el reporte académico.')));
  }, []);

  const exportar = () => {
    const filas = reporte.cursos.map((c) => ({
      Código: c.codigo,
      Curso: c.nombre,
      Categoría: c.categoria,
      Profesor: c.profesor,
      Inscritos: c.inscritos,
      Promedio: c.promedio,
      'Aprobación %': c.porcentajeAprobacion,
      'Asistencia %': c.porcentajeAsistencia,
    }));
    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet(filas), 'Rendimiento');
    XLSX.writeFile(libro, 'Reporte_Academico_EducaPro.xlsx');
  };

  if (error) return <Container className="my-5"><Alert variant="danger">{error}</Alert></Container>;
  if (!reporte) return <Container className="my-5 text-center"><Spinner animation="border" /></Container>;

  return (
    <Container className="my-5">
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <h2 className="fw-bold text-dark m-0">Reportes Estratégicos y Rendimiento Académico</h2>
        <Button variant="success" className="fw-bold" onClick={exportar} disabled={!reporte.cursos.length}>
          📊 Exportar a Excel (.xlsx)
        </Button>
      </div>

      <Row className="g-4 mb-5">
        <Indicador titulo="Estudiantes Matriculados" valor={reporte.totalMatriculas.toLocaleString('es-CL')} />
        <Indicador titulo="Tasa de Aprobación" valor={porcentaje(reporte.porcentajeAprobacion)} color="text-success" />
        <Indicador titulo="Promedio General" valor={promedio(reporte.promedioGeneral)} color="text-primary" />
        <Indicador titulo="Asistencia Promedio" valor={porcentaje(reporte.porcentajeAsistencia)} />
        <Indicador titulo="Cursos sin Profesor" valor={`${reporte.cursosSinProfesor} / ${reporte.totalCursos}`} color="text-danger" />
      </Row>

      <Card className="shadow-sm border-0 rounded-3 p-4 bg-white">
        <h3 className="h5 fw-bold text-dark mb-3">Eficiencia de Cursos</h3>
        <Table responsive striped hover className="align-middle">
          <thead className="table-dark">
            <tr>
              <th>Curso</th><th>Categoría</th><th>Profesor</th><th>Inscritos</th>
              <th>Promedio</th><th>Aprobación</th><th>Asistencia</th><th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {reporte.cursos.map((c) => {
              const estado = estadoCurso(c);
              return (
                <tr key={c.codigo}>
                  <td className="fw-bold">{c.codigo} - {c.nombre}</td>
                  <td>{c.categoria}</td>
                  <td>{c.profesor}</td>
                  <td>{c.inscritos}</td>
                  <td>{promedio(c.promedio)}</td>
                  <td>{porcentaje(c.porcentajeAprobacion)}</td>
                  <td>{porcentaje(c.porcentajeAsistencia)}</td>
                  <td><Badge bg={estado.variant}>{estado.texto}</Badge></td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </Card>
    </Container>
  );
}
