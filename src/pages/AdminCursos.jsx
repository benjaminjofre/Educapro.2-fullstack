import { useEffect, useState } from 'react';
import { Container, Card, Table, Button, Modal, Form, Alert, Row, Col } from 'react-bootstrap';
import axios from 'axios';

const VACIO = {
  codigo: '', nombre: '', area: '', duracion: '',
  cuposSeccion: 20, totalAnual: 0, profesor: '', precio: 0, img: ''
};

const CAMPOS = [
  ['codigo', 'Código', 'text'],
  ['nombre', 'Nombre', 'text'],
  ['area', 'Área', 'text'],
  ['duracion', 'Duración', 'text'],
  ['profesor', 'Profesor', 'text'],
  ['cuposSeccion', 'Cupos por sección', 'number'],
  ['totalAnual', 'Cupos anuales', 'number'],
  ['precio', 'Precio (CLP)', 'number'],
  ['img', 'URL de imagen', 'text'],
];

export default function AdminCursos() {
  const [cursos, setCursos] = useState([]);
  const [form, setForm] = useState(null);          // null = modal cerrado
  const [editando, setEditando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [errorForm, setErrorForm] = useState('');

  const cargar = () =>
    axios.get('/api/v1/cursos')
      .then((r) => setCursos(r.data))
      .catch(() => setAviso({ tipo: 'danger', texto: 'No se pudo cargar el catálogo.' }));

  useEffect(() => { cargar(); }, []);

  const nuevo = () => { setForm({ ...VACIO }); setEditando(false); setErrorForm(''); };
  const editar = (c) => { setForm({ ...c, img: c.img || '' }); setEditando(true); setErrorForm(''); };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const guardar = async (e) => {
    e.preventDefault();
    const body = {
      ...form,
      cuposSeccion: Number(form.cuposSeccion),
      totalAnual: Number(form.totalAnual),
      precio: Number(form.precio),
    };
    try {
      if (editando) await axios.put(`/api/v1/cursos/${form.codigo}`, body);
      else await axios.post('/api/v1/cursos', body);
      setAviso({ tipo: 'success', texto: editando ? 'Curso actualizado.' : 'Curso creado.' });
      setForm(null);
      cargar();
    } catch (err) {
      setErrorForm(err.response?.data?.message || 'No se pudo guardar el curso.');
    }
  };

  const eliminar = async (c) => {
    if (!window.confirm(`¿Eliminar el curso ${c.codigo} - ${c.nombre}?`)) return;
    try {
      await axios.delete(`/api/v1/cursos/${c.codigo}`);
      setAviso({ tipo: 'success', texto: 'Curso eliminado.' });
      cargar();
    } catch (err) {
      setAviso({ tipo: 'danger', texto: err.response?.data?.message || 'No se pudo eliminar.' });
    }
  };

  return (
    <Container className="my-5">
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <h2 className="fw-bold text-dark m-0">Administración de Cursos</h2>
        <Button variant="success" className="fw-bold" onClick={nuevo}>+ Nuevo curso</Button>
      </div>

      {aviso && (
        <Alert variant={aviso.tipo} dismissible onClose={() => setAviso(null)}>{aviso.texto}</Alert>
      )}

      <Card className="shadow-sm border-0 p-4 bg-white">
        <Table responsive striped hover className="align-middle">
          <thead className="table-primary">
            <tr>
              <th>Código</th><th>Nombre</th><th>Área</th><th>Profesor</th>
              <th>Precio</th><th className="text-end">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {cursos.map((c) => (
              <tr key={c.codigo}>
                <td className="fw-bold">{c.codigo}</td>
                <td>{c.nombre}</td>
                <td>{c.area}</td>
                <td>{c.profesor}</td>
                <td>${c.precio.toLocaleString('es-CL')}</td>
                <td className="text-end">
                  <Button size="sm" variant="outline-primary" className="me-2" onClick={() => editar(c)}>
                    Editar
                  </Button>
                  <Button size="sm" variant="outline-danger" onClick={() => eliminar(c)}>
                    Eliminar
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>

      <Modal show={!!form} onHide={() => setForm(null)} centered size="lg">
        <Form onSubmit={guardar}>
          <Modal.Header closeButton>
            <Modal.Title>{editando ? `Editar ${form?.codigo}` : 'Nuevo curso'}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {errorForm && <Alert variant="danger" className="py-2 small">{errorForm}</Alert>}
            <Row className="g-3">
              {form && CAMPOS.map(([name, label, type]) => (
                <Col md={6} key={name}>
                  <Form.Group controlId={`curso-${name}`}>
                    <Form.Label className="fw-semibold">{label}</Form.Label>
                    <Form.Control
                      type={type}
                      name={name}
                      value={form[name]}
                      onChange={handleChange}
                      required={name !== 'img'}
                      disabled={name === 'codigo' && editando}
                      min={type === 'number' ? 0 : undefined}
                    />
                  </Form.Group>
                </Col>
              ))}
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setForm(null)}>Cancelar</Button>
            <Button type="submit" variant="primary">Guardar</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
}