import { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert } from 'react-bootstrap';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import {
  normalizarRun, runValido, telefonoValido, clp, mensajeError,
} from '../utils/validaciones';

export function validarInscripcion(f) {
  const errores = {};
  if (!f.nombre.trim()) errores.nombre = 'Ingresa tu nombre completo.';
  if (!runValido(f.rut)) errores.rut = 'Ingresa un RUT válido.';
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) errores.email = 'Ingresa un correo electrónico válido.';
  if (!telefonoValido(f.telefono)) errores.telefono = 'Ingresa un teléfono con formato +569XXXXXXXX.';
  if (!f.curso) errores.curso = 'Selecciona un curso de la lista.';
  return errores;
}

export default function Contacto() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [cursos, setCursos] = useState([]);
  const [formData, setFormData] = useState({ nombre: '', rut: '', email: '', telefono: '', curso: '' });
  const [errores, setErrores] = useState({});
  const [mensajeExito, setMensajeExito] = useState('');
  const [errorApi, setErrorApi] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const preseleccion = params.get('curso') || '';
    axios.get('/api/v1/cursos')
      .then((r) => {
        const lista = Array.isArray(r?.data) ? r.data : [];
        setCursos(lista);
        if (preseleccion && lista.some((c) => c.codigo === preseleccion)) {
          setFormData((f) => ({ ...f, curso: preseleccion }));
        }
      })
      .catch(() => setErrorApi('No se pudo cargar el catálogo de cursos.'));

    axios.get('/api/v1/auth/me')
      .then((r) => {
        const yo = r?.data;
        if (!yo) return;
        setFormData((f) => ({
          ...f,
          nombre: f.nombre || yo.nombreCompleto || '',
          rut: f.rut || yo.run || '',
          email: f.email || yo.email || '',
        }));
      })
      .catch(() => {});
  }, [params]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorApi('');
    const encontrados = validarInscripcion(formData);
    setErrores(encontrados);
    if (Object.keys(encontrados).length) return;

    const curso = cursos.find((c) => c.codigo === formData.curso);
    setEnviando(true);
    try {
      const { data } = await axios.post('/api/v1/inscribir', {
        nombre: formData.nombre.trim(),
        rut: normalizarRun(formData.rut),
        email: formData.email.trim(),
        telefono: formData.telefono.replace(/\s/g, ''),
        curso: curso ? `${curso.codigo} - ${curso.nombre}` : formData.curso,
      });
      setMensajeExito(data?.message || 'Inscripción registrada');
      setTimeout(() => navigate(`/pago/${data?.data?.id ?? ''}`), 800);
    } catch (err) {
      setErrorApi(mensajeError(err, 'No se pudo registrar la inscripción.'));
    } finally {
      setEnviando(false);
    }
  };

  const seleccionado = cursos.find((c) => c.codigo === formData.curso);

  return (
    <Container className="my-5">
      <Row className="justify-content-center">
        <Col lg={10} xl={9}>
          <Card className="shadow-sm border-0 rounded-4 p-4 p-md-5 bg-white">
            <h1 className="h3 fw-bold text-primary mb-4">Formulario de Inscripción</h1>

            {mensajeExito && (
              <Alert variant="success" className="mb-4">
                ¡{mensajeExito} con éxito! Redirigiendo al Pago de Matrícula...
              </Alert>
            )}
            {errorApi && <Alert variant="danger" className="mb-4">{errorApi}</Alert>}

            <Form noValidate onSubmit={handleSubmit}>
              <Row className="g-3">
                <Col md={6}>
                  <Form.Group controlId="txtNombre">
                    <Form.Label className="fw-semibold text-dark">Nombre Completo</Form.Label>
                    <Form.Control
                      type="text" name="nombre" placeholder="Ej: Juan Pérez"
                      value={formData.nombre} onChange={handleChange} isInvalid={!!errores.nombre}
                    />
                    <Form.Control.Feedback type="invalid">{errores.nombre}</Form.Control.Feedback>
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group controlId="txtRut">
                    <Form.Label className="fw-semibold text-dark">RUT Alumno/a</Form.Label>
                    <Form.Control
                      type="text" name="rut" placeholder="12.345.678-5"
                      value={formData.rut} onChange={handleChange} isInvalid={!!errores.rut}
                    />
                    <Form.Control.Feedback type="invalid">{errores.rut}</Form.Control.Feedback>
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group controlId="txtEmail">
                    <Form.Label className="fw-semibold text-dark">Correo Electrónico</Form.Label>
                    <Form.Control
                      type="email" name="email" placeholder="nombre@duoc.cl"
                      value={formData.email} onChange={handleChange} isInvalid={!!errores.email}
                    />
                    <Form.Control.Feedback type="invalid">{errores.email}</Form.Control.Feedback>
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group controlId="txtTelefono">
                    <Form.Label className="fw-semibold text-dark">Teléfono de Contacto</Form.Label>
                    <Form.Control
                      type="tel" name="telefono" placeholder="+56912345678"
                      value={formData.telefono} onChange={handleChange} isInvalid={!!errores.telefono}
                    />
                    <Form.Control.Feedback type="invalid">{errores.telefono}</Form.Control.Feedback>
                  </Form.Group>
                </Col>

                <Col xs={12}>
                  <Form.Group controlId="selectCurso">
                    <Form.Label className="fw-semibold text-dark">Curso a Inscribir</Form.Label>
                    <Form.Select name="curso" value={formData.curso} onChange={handleChange} isInvalid={!!errores.curso}>
                      <option value="" disabled>Selecciona una asignatura...</option>
                      {cursos.map((c) => (
                        <option key={c.codigo} value={c.codigo} disabled={c.disponible <= 0}>
                          {c.codigo} - {c.nombre} ({clp(c.precioVigente ?? c.precio)}){c.disponible <= 0 ? ' - sin cupos' : ''}
                        </option>
                      ))}
                    </Form.Select>
                    <Form.Control.Feedback type="invalid">{errores.curso}</Form.Control.Feedback>
                  </Form.Group>
                  {seleccionado && (
                    <p className="small text-muted mt-2 mb-0">
                      Cupos disponibles: {seleccionado.disponible} · Profesor: {seleccionado.profesor}
                    </p>
                  )}
                </Col>

                <Col xs={12} className="mt-4 text-end">
                  <Button type="submit" variant="primary" size="lg" className="px-4 py-2 fw-semibold fs-6" disabled={enviando}>
                    Continuar al Pago de Matrícula
                  </Button>
                </Col>
              </Row>
            </Form>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}
