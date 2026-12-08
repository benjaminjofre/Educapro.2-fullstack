import { useEffect, useState } from 'react';
import { Container, Row, Col, Button, Badge, Form, Alert, Spinner } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import CourseCard from '../components/CourseCard';
import SeccionContacto from '../components/SeccionContacto';
import { useAuth } from '../auth/AuthContext';
import { useCarrito } from '../carrito/CarritoContext';

const PUEDE_COMPRAR = ['ESTUDIANTE', 'ADMIN'];

export default function Home() {
  const navigate = useNavigate();
  const { auth } = useAuth();
  const { agregar } = useCarrito();
  const [cursos, setCursos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [categoria, setCategoria] = useState('');
  const [soloOfertas, setSoloOfertas] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    axios.get('/api/v1/categorias')
      .then((r) => setCategorias(Array.isArray(r.data) ? r.data : []))
      .catch(() => setCategorias([]));
  }, []);

  useEffect(() => {
    let activo = true;
    const url = soloOfertas ? '/api/v1/cursos/ofertas' : '/api/v1/cursos';
    const params = !soloOfertas && categoria ? { params: { categoria } } : undefined;
    axios.get(url, params)
      .then((r) => {
        if (!activo) return;
        setCursos(Array.isArray(r.data) ? r.data : []);
        setError('');
      })
      .catch(() => activo && setError('No se pudo cargar el catálogo. Verifica que el gateway esté disponible.'))
      .finally(() => activo && setCargando(false));
    return () => { activo = false; };
  }, [categoria, soloOfertas]);

  const visibles = soloOfertas && categoria ? cursos.filter((c) => c.area === categoria) : cursos;

  const exigirSesion = () => {
    if (!auth) {
      navigate('/login');
      return false;
    }
    if (!PUEDE_COMPRAR.includes(auth.rol)) {
      setAviso('Solo los estudiantes pueden inscribirse en cursos.');
      return false;
    }
    return true;
  };

  const matricular = (codigo) => {
    if (exigirSesion()) navigate(`/contacto?curso=${encodeURIComponent(codigo)}`);
  };

  const agregarAlCarrito = (codigo) => {
    if (!exigirSesion()) return;
    const curso = cursos.find((c) => c.codigo === codigo);
    if (curso) {
      agregar(curso);
      setAviso(`${curso.nombre} se agregó al carrito.`);
    }
  };

  return (
    <>
      <Container className="my-5">
        <div className="bg-light p-4 p-md-5 rounded-3 mb-5 border shadow-sm">
          <Row className="align-items-center g-4">
            <Col lg={7}>
              <Badge bg="primary" className="mb-3 px-3 py-2 fs-6">Admisión 2026 Abierta</Badge>
              <h1 className="display-5 fw-bold text-dark mb-3">Construye tu futuro profesional en EducaPro</h1>
              <p className="lead text-muted mb-4">
                Aprende con metodologías prácticas, tecnología de vanguardia y docentes expertos en la industria.
              </p>
              <div className="d-flex gap-3">
                <Button as={Link} to={auth ? '/contacto' : '/login'} variant="warning" size="lg" className="text-dark fw-bold shadow-sm">
                  Inscribirme Ahora
                </Button>
                <Button href="#catalogo" variant="outline-primary" size="lg">Explorar Cursos</Button>
              </div>
            </Col>
            <Col lg={5}>
              <img
                src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1000&q=80"
                alt="Estudiantes EducaPro"
                className="img-fluid rounded shadow"
              />
            </Col>
          </Row>
        </div>

        <section id="catalogo">
          <div className="text-center mb-4">
            <h2 className="fw-bold text-dark display-6">Catálogo de Cursos Oficiales</h2>
            <p className="text-muted fs-5">Cupos y precios en línea desde el microservicio de catálogo</p>
          </div>

          <Row className="g-3 mb-4 align-items-end">
            <Col md={5}>
              <Form.Group controlId="filtroCategoria">
                <Form.Label className="fw-semibold">Categoría</Form.Label>
                <Form.Select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                  <option value="">Todas las categorías</option>
                  {categorias.map((c) => (
                    <option key={c.id ?? c.nombre} value={c.nombre}>{c.nombre}</option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Check
                type="switch"
                id="filtroOfertas"
                label="Solo cursos en oferta"
                checked={soloOfertas}
                onChange={(e) => setSoloOfertas(e.target.checked)}
              />
            </Col>
          </Row>

          {aviso && <Alert variant="info" dismissible onClose={() => setAviso('')}>{aviso}</Alert>}
          {error && <Alert variant="danger">{error}</Alert>}
          {cargando && <div className="text-center my-4"><Spinner animation="border" /></div>}
          {!cargando && !error && visibles.length === 0 && (
            <Alert variant="secondary">No hay cursos para el filtro seleccionado.</Alert>
          )}

          <Row className="g-4">
            {visibles.map((curso) => (
              <Col md={6} lg={4} key={curso.codigo}>
                <CourseCard
                  codigo={curso.codigo}
                  nombre={curso.nombre}
                  area={curso.area}
                  duracion={curso.duracion}
                  precio={curso.precio}
                  precioOferta={curso.precioOferta}
                  enOferta={curso.enOferta}
                  cupos={curso.disponible}
                  descripcion={curso.descripcion}
                  profesor={curso.profesor}
                  img={curso.img}
                  onSelect={matricular}
                  onAgregar={agregarAlCarrito}
                />
              </Col>
            ))}
          </Row>
        </section>
      </Container>
      <SeccionContacto />
    </>
  );
}
