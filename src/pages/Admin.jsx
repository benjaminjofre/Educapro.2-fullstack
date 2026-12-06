import { useCallback, useEffect, useState } from 'react';
import { Container, Card, Table, Button, Badge, Form, Modal, Alert, Row, Col } from 'react-bootstrap';
import axios from 'axios';
import {
  REGIONES, normalizarRun, runValido, correoValido, claveValida, mensajeError,
} from '../utils/validaciones';

export const ROLES_USUARIO = ['ADMIN', 'VENDEDOR', 'ESTUDIANTE', 'PROFESOR', 'COORDINADOR', 'DIRECTOR'];

const COLOR_ROL = {
  ADMIN: 'danger', VENDEDOR: 'warning', ESTUDIANTE: 'primary',
  PROFESOR: 'success', COORDINADOR: 'info', DIRECTOR: 'dark',
};

const VACIO = {
  run: '', nombre: '', apellidos: '', email: '', password: '', fechaNacimiento: '',
  rol: 'ESTUDIANTE', region: '', comuna: '', direccion: '',
};

export function validarUsuario(f, editando) {
  const errores = {};
  if (!runValido(f.run)) errores.run = 'RUN inválido.';
  if (!f.nombre.trim()) errores.nombre = 'Obligatorio.';
  if (!f.apellidos.trim()) errores.apellidos = 'Obligatorio.';
  if (!correoValido(f.email)) errores.email = 'Solo @duoc.cl, @profesor.duoc.cl o @gmail.com.';
  if ((!editando || f.password) && !claveValida(f.password)) errores.password = 'Entre 4 y 10 caracteres.';
  if (!f.direccion.trim()) errores.direccion = 'Obligatorio.';
  return errores;
}

export default function Admin() {
  const [usuarios, setUsuarios] = useState([]);
  const [filtro, setFiltro] = useState('');
  const [form, setForm] = useState(null);
  const [editandoId, setEditandoId] = useState(null);
  const [errores, setErrores] = useState({});
  const [errorForm, setErrorForm] = useState('');
  const [aviso, setAviso] = useState(null);

  const cargar = useCallback(() => axios.get('/api/v1/usuarios')
    .then((r) => setUsuarios(Array.isArray(r.data) ? r.data : []))
    .catch((err) => setAviso({ tipo: 'danger', texto: mensajeError(err, 'No se pudieron cargar los usuarios.') })), []);

  useEffect(() => { cargar(); }, [cargar]);

  const abrir = (u) => {
    setErrores({});
    setErrorForm('');
    if (u) {
      setEditandoId(u.id);
      setForm({
        run: u.run || '', nombre: u.nombre || '', apellidos: u.apellidos || '', email: u.email || '',
        password: '', fechaNacimiento: u.fechaNacimiento || '', rol: u.rol, region: u.region || '',
        comuna: u.comuna || '', direccion: u.direccion || '',
      });
    } else {
      setEditandoId(null);
      setForm({ ...VACIO });
    }
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const guardar = async (e) => {
    e.preventDefault();
    const encontrados = validarUsuario(form, !!editandoId);
    setErrores(encontrados);
    if (Object.keys(encontrados).length) return;
    const body = {
      ...form,
      run: normalizarRun(form.run),
      password: form.password || null,
      fechaNacimiento: form.fechaNacimiento || null,
      region: form.region || null,
      comuna: form.comuna || null,
    };
    try {
      if (editandoId) await axios.put(`/api/v1/usuarios/${editandoId}`, body);
      else await axios.post('/api/v1/usuarios', body);
      setAviso({ tipo: 'success', texto: editandoId ? 'Usuario actualizado.' : 'Usuario creado.' });
      setForm(null);
      cargar();
    } catch (err) {
      setErrorForm(mensajeError(err, 'No se pudo guardar el usuario.'));
    }
  };

  const eliminar = async (u) => {
    if (!window.confirm(`¿Eliminar a ${u.nombreCompleto} (${u.email})?`)) return;
    try {
      await axios.delete(`/api/v1/usuarios/${u.id}`);
      setAviso({ tipo: 'success', texto: 'Usuario eliminado.' });
      cargar();
    } catch (err) {
      setAviso({ tipo: 'danger', texto: mensajeError(err, 'No se pudo eliminar el usuario.') });
    }
  };

  const visibles = filtro ? usuarios.filter((u) => u.rol === filtro) : usuarios;

  const campo = (name, label, props = {}) => (
    <Col md={6}>
      <Form.Group controlId={`usuario-${name}`}>
        <Form.Label className="fw-semibold">{label}</Form.Label>
        <Form.Control name={name} value={form[name]} onChange={handleChange} isInvalid={!!errores[name]} {...props} />
        <Form.Control.Feedback type="invalid">{errores[name]}</Form.Control.Feedback>
      </Form.Group>
    </Col>
  );

  return (
    <Container className="my-5">
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <h2 className="fw-bold text-dark m-0">Gestión de Usuarios</h2>
        <div className="d-flex gap-2">
          <Form.Select size="sm" aria-label="Filtrar por rol" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
            <option value="">Todos los roles</option>
            {ROLES_USUARIO.map((r) => <option key={r} value={r}>{r}</option>)}
          </Form.Select>
          <Button variant="success" className="fw-bold text-nowrap" onClick={() => abrir(null)}>+ Nuevo usuario</Button>
        </div>
      </div>

      {aviso && <Alert variant={aviso.tipo} dismissible onClose={() => setAviso(null)}>{aviso.texto}</Alert>}

      <Card className="shadow-sm border-0 p-4 bg-white">
        <Table responsive striped hover className="align-middle">
          <thead className="table-primary">
            <tr><th>RUN</th><th>Nombre</th><th>Correo</th><th>Rol</th><th>Comuna</th><th className="text-end">Acciones</th></tr>
          </thead>
          <tbody>
            {visibles.map((u) => (
              <tr key={u.id}>
                <td>{u.run}</td>
                <td className="fw-semibold">{u.nombreCompleto}</td>
                <td>{u.email}</td>
                <td><Badge bg={COLOR_ROL[u.rol] || 'secondary'}>{u.rol}</Badge></td>
                <td>{u.comuna}</td>
                <td className="text-end text-nowrap">
                  <Button size="sm" variant="outline-primary" className="me-2" onClick={() => abrir(u)}>Editar</Button>
                  <Button size="sm" variant="outline-danger" onClick={() => eliminar(u)}>Eliminar</Button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="table-light">
            <tr><td colSpan={6} className="fw-bold">Total: {visibles.length} usuario(s)</td></tr>
          </tfoot>
        </Table>
      </Card>

      <Modal show={!!form} onHide={() => setForm(null)} centered size="lg">
        <Form noValidate onSubmit={guardar}>
          <Modal.Header closeButton>
            <Modal.Title>{editandoId ? 'Editar usuario' : 'Nuevo usuario'}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {errorForm && <Alert variant="danger" className="py-2 small">{errorForm}</Alert>}
            {form && (
              <Row className="g-3">
                {campo('run', 'RUN', { maxLength: 12 })}
                <Col md={6}>
                  <Form.Group controlId="usuario-rol">
                    <Form.Label className="fw-semibold">Rol</Form.Label>
                    <Form.Select name="rol" value={form.rol} onChange={handleChange}>
                      {ROLES_USUARIO.map((r) => <option key={r} value={r}>{r}</option>)}
                    </Form.Select>
                  </Form.Group>
                </Col>
                {campo('nombre', 'Nombre', { maxLength: 50 })}
                {campo('apellidos', 'Apellidos', { maxLength: 100 })}
                {campo('email', 'Correo', { type: 'email', maxLength: 100 })}
                {campo('password', editandoId ? 'Contraseña (vacío = sin cambios)' : 'Contraseña', { type: 'password', maxLength: 10 })}
                {campo('fechaNacimiento', 'Fecha de nacimiento', { type: 'date' })}
                <Col md={6}>
                  <Form.Group controlId="usuario-region">
                    <Form.Label className="fw-semibold">Región</Form.Label>
                    <Form.Select name="region" value={form.region} onChange={handleChange}>
                      <option value="">Selecciona...</option>
                      {REGIONES.map((r) => <option key={r} value={r}>{r}</option>)}
                    </Form.Select>
                  </Form.Group>
                </Col>
                {campo('comuna', 'Comuna', { maxLength: 100 })}
                {campo('direccion', 'Dirección', { maxLength: 300 })}
              </Row>
            )}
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
