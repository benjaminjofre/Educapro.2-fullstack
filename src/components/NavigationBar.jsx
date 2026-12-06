import { Navbar, Nav, Container, Button, Badge } from 'react-bootstrap';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useCarrito } from '../carrito/CarritoContext';

export const ENLACES = {
  ESTUDIANTE: [['/', 'Cursos'], ['/contacto', 'Inscripción'], ['/pago', 'Mis Pagos'], ['/estudiante', 'Mi Portal']],
  VENDEDOR: [['/', 'Cursos'], ['/vendedor', 'Panel Vendedor']],
  PROFESOR: [['/', 'Cursos'], ['/profesor', 'Portal Docente']],
  COORDINADOR: [['/', 'Cursos'], ['/coordinador', 'Coordinación']],
  DIRECTOR: [['/', 'Cursos'], ['/director', 'Reportes Académicos']],
  ADMIN: [['/', 'Cursos'], ['/admin', 'Usuarios'], ['/admin/cursos', 'Gestión de Cursos'],
          ['/vendedor', 'Ventas'], ['/estadisticas', 'Estadísticas'], ['/director', 'Director'],
          ['/coordinador', 'Coordinador'], ['/profesor', 'Docentes']],
};

const PUEDE_COMPRAR = ['ESTUDIANTE', 'ADMIN'];

export default function NavigationBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { auth, logout } = useAuth();
  const carrito = useCarrito();

  const enlaces = auth ? ENLACES[auth.rol] || [['/', 'Cursos']] : [['/', 'Cursos']];
  const mostrarCarrito = auth && PUEDE_COMPRAR.includes(auth.rol);

  const salir = () => {
    logout();
    carrito?.vaciar();
    navigate('/');
  };

  return (
    <Navbar bg="primary" variant="dark" expand="lg" className="shadow-sm sticky-top">
      <Container>
        <Navbar.Brand as={Link} to="/" className="text-warning fw-bold fs-4">
          🎓 EducaPro
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="navbarNav" />
        <Navbar.Collapse id="navbarNav">
          <Nav className="me-auto" activeKey={location.pathname}>
            {enlaces.map(([ruta, texto]) => (
              <Nav.Link key={ruta} as={Link} to={ruta} eventKey={ruta}>{texto}</Nav.Link>
            ))}
          </Nav>
          <Nav className="align-items-lg-center gap-2">
            {mostrarCarrito && (
              <Nav.Link as={Link} to="/carrito" eventKey="/carrito">
                🛒 Carrito <Badge bg="warning" text="dark">{carrito?.cantidad || 0}</Badge>
              </Nav.Link>
            )}
            {auth ? (
              <>
                <Navbar.Text className="text-white small">{auth.nombre} ({auth.rol})</Navbar.Text>
                <Button variant="outline-light" size="sm" onClick={salir}>Cerrar sesión</Button>
              </>
            ) : (
              <Nav.Link as={Link} to="/login">Iniciar sesión</Nav.Link>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}
