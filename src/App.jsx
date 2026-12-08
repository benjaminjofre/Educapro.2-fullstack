import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { CarritoProvider } from './carrito/CarritoContext';
import RoleGuard from './components/RoleGuard';
import NavigationBar from './components/NavigationBar';
import PieContacto from './components/PieContacto';
import Home from './pages/Home';
import Acceso from './pages/Acceso';
import Contacto from './pages/Contacto';
import Carrito from './pages/Carrito';
import Pago from './pages/Pago';
import Estudiante from './pages/Estudiante';
import Profesor from './pages/Profesor';
import Admin from './pages/Admin';
import AdminCursos from './pages/AdminCursos';
import Estadisticas from './pages/Estadisticas';
import Director from './pages/Director';
import Coordinador from './pages/Coordinador';
import Vendedor from './pages/Vendedor';

export const ROLES = {
  COMPRA: ['ESTUDIANTE', 'ADMIN'],
  ESTUDIANTE: ['ESTUDIANTE'],
  VENDEDOR: ['VENDEDOR', 'ADMIN'],
  ADMIN: ['ADMIN'],
  DIRECTOR: ['DIRECTOR', 'ADMIN'],
  COORDINADOR: ['COORDINADOR', 'ADMIN'],
  PROFESOR: ['PROFESOR', 'ADMIN'],
};

export function Rutas() {
  return (
    <>
      <NavigationBar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Acceso />} />

        <Route path="/contacto" element={<RoleGuard roles={ROLES.COMPRA}><Contacto /></RoleGuard>} />
        <Route path="/carrito" element={<RoleGuard roles={ROLES.COMPRA}><Carrito /></RoleGuard>} />
        <Route path="/pago/:id?" element={<RoleGuard roles={ROLES.COMPRA}><Pago /></RoleGuard>} />
        <Route path="/estudiante" element={<RoleGuard roles={ROLES.ESTUDIANTE}><Estudiante /></RoleGuard>} />

        <Route path="/vendedor" element={<RoleGuard roles={ROLES.VENDEDOR}><Vendedor /></RoleGuard>} />

        <Route path="/admin" element={<RoleGuard roles={ROLES.ADMIN}><Admin /></RoleGuard>} />
        <Route path="/admin/cursos" element={<RoleGuard roles={ROLES.ADMIN}><AdminCursos /></RoleGuard>} />
        <Route path="/estadisticas" element={<RoleGuard roles={ROLES.ADMIN}><Estadisticas /></RoleGuard>} />

        <Route path="/director" element={<RoleGuard roles={ROLES.DIRECTOR}><Director /></RoleGuard>} />
        <Route path="/coordinador" element={<RoleGuard roles={ROLES.COORDINADOR}><Coordinador /></RoleGuard>} />
        <Route path="/profesor" element={<RoleGuard roles={ROLES.PROFESOR}><Profesor /></RoleGuard>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <PieContacto />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CarritoProvider>
        <Router>
          <Rutas />
        </Router>
      </CarritoProvider>
    </AuthProvider>
  );
}
