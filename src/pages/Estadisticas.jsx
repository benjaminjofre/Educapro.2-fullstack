import { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Table, Button, Alert } from 'react-bootstrap';
import * as XLSX from 'xlsx';
import axios from 'axios';
import { clp, mensajeError } from '../utils/validaciones';

function Tarjeta({ titulo, valor, detalle, borde = 'primary' }) {
  return (
    <Col md={6} lg={3}>
      <Card className={`text-center shadow-sm border-${borde} h-100`}>
        <Card.Body>
          <Card.Title className={`text-${borde} h6`}>{titulo}</Card.Title>
          <p className="display-6 fw-bold my-2">{valor}</p>
          {detalle && <p className="text-muted small mb-0">{detalle}</p>}
        </Card.Body>
      </Card>
    </Col>
  );
}

export default function Estadisticas() {
  const [stats, setStats] = useState(null);
  const [reporteCursos, setReporteCursos] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    axios.get('/api/v1/stats')
      .then((r) => setStats(r.data))
      .catch((err) => setError(mensajeError(err, 'No se pudieron obtener las estadísticas.')));
    axios.get('/api/v1/reportes/academico')
      .then((r) => setReporteCursos(r.data?.cursos || []))
      .catch(() => {});
  }, []);

  const exportarAExcel = () => {
    const filas = reporteCursos.map((c) => ({
      Código: c.codigo, Curso: c.nombre, Categoría: c.categoria, Profesor: c.profesor,
      Inscritos: c.inscritos, Promedio: c.promedio, 'Aprobación %': c.porcentajeAprobacion,
    }));
    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet(filas), 'Reporte_Inscritos');
    if (stats) XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet([stats]), 'Indicadores');
    XLSX.writeFile(libro, 'Reporte_Calificaciones_EducaPro.xlsx');
  };

  return (
    <Container className="my-5">
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <h2 className="fw-bold text-dark m-0">Reportes de Eficiencia Académica</h2>
        <Button variant="success" onClick={exportarAExcel} className="fw-bold" disabled={!reporteCursos.length}>
          📊 Exportar a Excel (.xlsx)
        </Button>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {stats && (
        <>
          <Row className="g-3 mb-3">
            <Tarjeta titulo="Total de Matrículas" valor={stats.totalMatriculas.toLocaleString('es-CL')} />
            <Tarjeta titulo="Índice de Aprobación" valor={stats.tasaAprobacion} borde="success" detalle="Según calificaciones registradas" />
            <Tarjeta titulo="Tiempo de Certificación" valor={stats.tiempoCertificacion} borde="warning" detalle="Reducido desde 5 días hábiles" />
            <Tarjeta titulo="Ventas Totales" valor={clp(stats.ventasTotales)} borde="info" />
          </Row>
          <Row className="g-3 mb-4">
            <Tarjeta titulo="Boletas Pagadas" valor={stats.boletasPagadas} borde="success" />
            <Tarjeta titulo="Boletas Pendientes" valor={stats.boletasPendientes} borde="warning" />
            <Tarjeta titulo="Boletas Rechazadas" valor={stats.boletasRechazadas} borde="danger" />
            <Tarjeta
              titulo="Usuarios / Cursos"
              valor={`${stats.totalUsuarios} / ${stats.totalCursos}`}
              borde="secondary"
              detalle={`${stats.cursosStockCritico} curso(s) con stock crítico`}
            />
          </Row>
        </>
      )}

      <Card className="shadow-sm border-0">
        <Card.Header className="bg-dark text-white">
          <h5 className="mb-0">Cantidad de Inscritos por Curso</h5>
        </Card.Header>
        <Card.Body>
          <Table responsive striped hover className="align-middle">
            <thead>
              <tr><th>Código</th><th>Nombre del Curso</th><th>Profesor</th><th className="text-center">Inscritos</th></tr>
            </thead>
            <tbody>
              {reporteCursos.map((item) => (
                <tr key={item.codigo}>
                  <td><strong>{item.codigo}</strong></td>
                  <td>{item.nombre}</td>
                  <td>{item.profesor}</td>
                  <td className="text-center"><span className="badge bg-success fs-6">{item.inscritos}</span></td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card.Body>
      </Card>
    </Container>
  );
}
