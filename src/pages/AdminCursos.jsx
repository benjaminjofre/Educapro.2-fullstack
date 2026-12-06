import { useCallback, useEffect, useState } from 'react';
import { Container, Card, Table, Button, Modal, Form, Alert, Row, Col, Badge } from 'react-bootstrap';
import axios from 'axios';
import { clp, mensajeError } from '../utils/validaciones';

const VACIO = {
  codigo: '', nombre: '', descripcion: '', area: '', duracion: '', profesor: '',
  cuposSeccion: 20, totalAnual: 0, precio: 0, precioOferta: '', stockCritico: '', img: '',
};

const CAMPOS = [
  ['codigo', 'Código', 'text', true],
  ['nombre', 'Nombre', 'text', true],
  ['area', 'Categoría', 'text', true],
  ['duracion', 'Duración', 'text', true],
  ['profesor', 'Profesor', 'text', true],
  ['cuposSeccion', 'Cupos por sección', 'number', true],
  ['totalAnual', 'Cupos anuales (stock)', 'number', true],
  ['stockCritico', 'Stock crítico (opcional)', 'number', false],
  ['precio', 'Precio (CLP)', 'number', true],
  ['precioOferta', 'Precio oferta (opcional)', 'number', false],
  ['img', 'URL de imagen', 'text', false],
];

const numeroOpcional = (v) => (v === '' || v === null || v === undefined ? null : Number(v));

export default function AdminCursos() {
  const [cursos, setCursos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [form, setForm] = useState(null);
  const [editando, setEditando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [errorForm, setErrorForm] = useState('');

  const cargar = useCallback(() => {
    axios.get('/api/v1/cursos')
      .then((r) => setCursos(Array.isArray(r.data) ? r.data : []))
      .catch(() => setAviso({ tipo: 'danger', texto: 'No se pudo cargar el catálogo.' }));
    axios.get('/api/v1/categorias')
      .then((r) => setCategorias(Array.isArray(r.data) ? r.data : []))
      .catch(() => {});
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const nuevo = () => { setForm({ ...VACIO }); setEditando(false); setErrorForm(''); };

  const editar = (c) => {
    setForm({
      ...VACIO,
      ...c,
      descripcion: c.descripcion || '',
      precioOferta: c.precioOferta ?? '',
      stockCritico: c.stockCritico ?? '',
      img: c.img || '',
    });
    setEditando(true);
    setErrorForm('');
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const guardar = async (e) => {
    e.preventDefault();
    if (form.precioOferta !== '' && Number(form.precioOferta) >= Number(form.precio)) {
      setErrorForm('El precio de oferta debe ser menor que el precio normal.');
      return;
    }
    const body = {
      codigo: form.codigo,
      nombre: form.nombre,
      descripcion: form.descripcion || null,
      area: form.area,
      duracion: form.duracion,
      profesor: form.profesor,
      cuposSeccion: Number(form.cuposSeccion),
      totalAnual: Number(form.totalAnual),
      precio: Number(form.precio),
      precioOferta: numeroOpcional(form.precioOferta),
      stockCritico: numeroOpcional(form.stockCritico),
      img: form.img || null,
    };
    try {
      if (editando) await axios.put(`/api/v1/cursos/${form.codigo}`, body);
      else await axios.post('/api/v1/cursos', body);
      setAviso({ tipo: 'success', texto: editando ? 'Curso actualizado.' : 'Curso creado.' });
      setForm(null);
      cargar();
    } catch (err) {
      setErrorForm(mensajeError(err, 'No se pudo guardar el curso.'));
    }
  };

  const eliminar = async (c) => {
    if (!window.confirm(`¿Eliminar el curso ${c.codigo} - ${c.nombre}?`)) return;
    try {
      await axios.delete(`/api/v1/cursos/${c.codigo}`);
      setAviso({ tipo: 'success', texto: 'Curso eliminado.' });
      cargar();
    } catch (err) {
      setAviso({ tipo: 'danger', texto: mensajeError(err, 'No se pudo eliminar.') });
    }
  };

  return (
    <Container className="my-5">
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <h2 className="fw-bold text-dark m-0">Administración de Cursos</h2>
        <Button variant="success" className="fw-bold" onClick={nuevo}>+ Nuevo curso</Button>
      </div>

      {aviso && <Alert variant={aviso.tipo} dismissible onClose={() => setAviso(null)}>{aviso.texto}</Alert>}

      <Card className="shadow-sm border-0 p-4 bg-white">
        <Table responsive striped hover className="align-middle">
          <thead className="table-primary">
            <tr>
              <th>Código</th><th>Nombre</th><th>Categoría</th><th>Profesor</th>
              <th>Precio</th><th>Disponibles</th><th className="text-end">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {cursos.map((c) => (
              <tr key={c.codigo}>
                <td className="fw-bold">{c.codigo}</td>
                <td>{c.nombre}</td>
                <td>{c.area}</td>
                <td>{c.profesor}</td>
                <td>
                  {c.enOferta ? (
                    <><span className="text-decoration-line-through text-muted me-1">{clp(c.precio)}</span><Badge bg="danger">{clp(c.precioOferta)}</Badge></>
                  ) : clp(c.precio)}
                </td>
                <td>
                  {c.disponible} / {c.totalAnual}
                  {c.stockCritico != null && c.disponible <= c.stockCritico && <Badge bg="warning" text="dark" className="ms-1">crítico</Badge>}
                </td>
                <td className="text-end text-nowrap">
                  <Button size="sm" variant="outline-primary" className="me-2" onClick={() => editar(c)}>Editar</Button>
                  <Button size="sm" variant="outline-danger" onClick={() => eliminar(c)}>Eliminar</Button>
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
              {form && CAMPOS.map(([name, label, type, obligatorio]) => (
                <Col md={6} key={name}>
                  <Form.Group controlId={`curso-${name}`}>
                    <Form.Label className="fw-semibold">{label}</Form.Label>
                    <Form.Control
                      type={type}
                      name={name}
                      value={form[name]}
                      onChange={handleChange}
                      required={obligatorio}
                      disabled={name === 'codigo' && editando}
                      min={type === 'number' ? (name === 'cuposSeccion' ? 1 : 0) : undefined}
                      minLength={name === 'codigo' ? 3 : undefined}
                      maxLength={name === 'codigo' ? 20 : undefined}
                      list={name === 'area' ? 'lista-categorias' : undefined}
                    />
                  </Form.Group>
                </Col>
              ))}
              {form && (
                <Col xs={12}>
                  <Form.Group controlId="curso-descripcion">
                    <Form.Label className="fw-semibold">Descripción</Form.Label>
                    <Form.Control as="textarea" rows={2} maxLength={500} name="descripcion" value={form.descripcion} onChange={handleChange} />
                  </Form.Group>
                </Col>
              )}
            </Row>
            <datalist id="lista-categorias">
              {categorias.map((c) => <option key={c.id ?? c.nombre} value={c.nombre} />)}
            </datalist>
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
