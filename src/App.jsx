import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import RoleGuard from './components/RoleGuard';
import NavigationBar from './components/NavigationBar';
import Home from './pages/Home';
import Acceso from './pages/Acceso';
import Contacto from './pages/Contacto';
import Pago from './pages/Pago';
import Estudiante from './pages/Estudiante';
import Profesor from './pages/Profesor';
import Admin from './pages/Admin';
import Estadisticas from './pages/Estadisticas';
import Director from './pages/Director';
import Coordinador from './pages/Coordinador';
import Vendedor from './pages/Vendedor';

const ESTUDIANTE = ['ESTUDIANTE', 'ADMIN'];
const SOLO_ADMIN = ['ADMIN'];

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <NavigationBar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Acceso />} />

          <Route path="/contacto" element={<RoleGuard roles={ESTUDIANTE}><Contacto /></RoleGuard>} />
          <Route path="/pago" element={<RoleGuard roles={ESTUDIANTE}><Pago /></RoleGuard>} />
          <Route path="/estudiante" element={<RoleGuard roles={ESTUDIANTE}><Estudiante /></RoleGuard>} />

          <Route path="/vendedor" element={<RoleGuard roles={['VENDEDOR', 'ADMIN']}><Vendedor /></RoleGuard>} />

          <Route path="/admin" element={<RoleGuard roles={SOLO_ADMIN}><Admin /></RoleGuard>} />
          <Route path="/estadisticas" element={<RoleGuard roles={SOLO_ADMIN}><Estadisticas /></RoleGuard>} />
          <Route path="/director" element={<RoleGuard roles={SOLO_ADMIN}><Director /></RoleGuard>} />
          <Route path="/coordinador" element={<RoleGuard roles={SOLO_ADMIN}><Coordinador /></RoleGuard>} />
          <Route path="/profesor" element={<RoleGuard roles={SOLO_ADMIN}><Profesor /></RoleGuard>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}