import React from 'react';
import { Navbar, Nav, Container, Button } from 'react-bootstrap';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const ENLACES = {
  ESTUDIANTE: [['/', 'Inicio'], ['/contacto', 'Inscripción'], ['/pago', 'Pago Matrícula'], ['/estudiante', 'Mi Portal']],
  VENDEDOR: [['/vendedor', 'Panel Vendedor']],
  ADMIN: [['/', 'Inicio'], ['/vendedor', 'Ventas'], ['/admin', 'Gestión Académica'],
          ['/estadisticas', 'Reportes'], ['/director', 'Director'],
          ['/coordinador', 'Coordinador'], ['/profesor', 'Docentes'], ['/admin/cursos', 'Cursos'],],
};

export default function NavigationBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { auth, logout } = useAuth();

  const enlaces = auth ? ENLACES[auth.rol] || [] : [['/', 'Inicio']];

  const salir = () => {
    logout();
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