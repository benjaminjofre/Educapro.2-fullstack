import { Navigate } from 'react-router-dom';
import { Container, Alert } from 'react-bootstrap';
import { useAuth } from '../auth/AuthContext';

export default function RoleGuard({ roles, children }) {
  const { auth } = useAuth();

  if (!auth) return <Navigate to="/login" replace />;

  if (!roles.includes(auth.rol)) {
    return (
      <Container className="my-5">
        <Alert variant="danger">
          Acceso denegado: tu rol no tiene permiso para ver esta sección.
        </Alert>
      </Container>
    );
  }
  return children;
}