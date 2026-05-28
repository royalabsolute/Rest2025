import { lazy } from 'react';

import AdminLayout from 'layouts/AdminLayout';
import ProtectedRoute from 'components/ProtectedRoute';

// Dashboard
const AdminDashboard = lazy(() => import('../views/dashboard/AdminDashboard'));
const SecretariaDashboard = lazy(() => import('../views/dashboard/SecretariaDashboard'));
const AlfabetizadorDashboard = lazy(() => import('../views/dashboard/AlfabetizadorDashboard'));
const DocenteDashboard = lazy(() => import('../views/dashboard/DocenteDashboard'));
const EstudianteDashboard = lazy(() => import('../views/dashboard/EstudianteDashboard'));
const DashboardRedirect = lazy(() => import('../views/dashboard/DashboardRedirect'));

// Asistencia pages
const AsistenciaScanner = lazy(() => import('../views/asistencia/Scanner'));
const AsistenciaManual = lazy(() => import('../views/asistencia/SuplenteWrapper'));
const HistorialAsistencia = lazy(() => import('../views/asistencia/HistorialAsistencia'));

// Estudiantes pages
const EstudiantesList = lazy(() => import('../views/estudiantes/EstudiantesList'));
const EstudiantesForm = lazy(() => import('../views/estudiantes/EstudiantesForm'));
const GestionUnificada = lazy(() => import('../views/estudiantes/GestionUnificada'));
const CodigosQR = lazy(() => import('../views/qr/CodigosQR'));

// Páginas específicas para estudiantes
const MiPerfil = lazy(() => import('../views/estudiante/MiPerfil'));
const MisAsistencias = lazy(() => import('../views/estudiante/MisAsistencias'));
const GenerarQR = lazy(() => import('../views/estudiante/GenerarQR'));

// QR pages
const GestionQR = lazy(() => import('../views/qr/GestionQR'));
const TestQRManager = lazy(() => import('../views/qr/TestQRManager'));

// Justificaciones pages
const GestionUnificadaJustificaciones = lazy(() => import('../views/justificaciones/GestionUnificadaJustificaciones'));
const CrearJustificacion = lazy(() => import('../views/justificaciones/CrearJustificacion'));
const MisJustificaciones = lazy(() => import('../views/justificaciones/MisJustificaciones'));

// Reportes pages
const HistorialCompleto = lazy(() => import('../views/reportes/HistorialCompleto'));
const ReportesAnalisis = lazy(() => import('../views/reportes/ReportesAnalisis'));

// Alfabetizadores pages
const GestionAlfabetizadoresUnificada = lazy(() => import('../views/alfabetizadores/GestionAlfabetizadoresUnificada'));

// Configuración y Sistema
const Configuracion = lazy(() => import('../views/configuracion/ConfiguracionNueva'));
const Respaldos = lazy(() => import('../views/respaldos/RespaldosNuevo'));

const MainRoutes = {
  path: '/app',
  element: (
    <ProtectedRoute>
      <AdminLayout />
    </ProtectedRoute>
  ),
  children: [
    {
      index: true,
      element: <DashboardRedirect />
    },
    {
      path: 'dashboard/admin',
      element: <AdminDashboard />
    },
    {
      path: 'dashboard/secretaria',
      element: <SecretariaDashboard />
    },
    {
      path: 'dashboard/alfabetizador',
      element: <AlfabetizadorDashboard />
    },
    {
      path: 'dashboard/docente',
      element: <DocenteDashboard />
    },
    {
      path: 'dashboard/estudiante',
      element: <EstudianteDashboard />
    },
    // Asistencia (solo docentes/alfabetizadores/admin)
    {
      path: 'asistencia/scanner',
      element: <AsistenciaScanner />
    },
    {
      path: 'asistencia/suplentes',
      element: <AsistenciaManual />
    },
    {
      path: 'asistencia/historial',
      element: <HistorialAsistencia />
    },
    {
      path: 'asistencia/hoy',
      element: <HistorialAsistencia />
    },
    // Estudiantes (según rol)
    {
      path: 'estudiantes',
      element: <EstudiantesList />
    },
    {
      path: 'estudiantes/gestion',
      element: <GestionUnificada />
    },
    {
      path: 'estudiantes/consulta',
      element: <EstudiantesList />
    },
    {
      path: 'estudiantes/nuevo',
      element: <EstudiantesForm />
    },
    {
      path: 'estudiantes/editar/:id',
      element: <EstudiantesForm />
    },
    {
      path: 'estudiantes/codigos',
      element: <CodigosQR />
    },
    // Páginas específicas para estudiantes
    {
      path: 'mi-perfil',
      element: <MiPerfil />
    },
    {
      path: 'mis-asistencias',
      element: <MisAsistencias />
    },
    {
      path: 'generar-qr',
      element: <GenerarQR />
    },
    // Gestión de QR (admin y secretaria)
    {
      path: 'qr-codes',
      element: <GestionQR />
    },
    // Justificaciones (según rol)
    {
      path: 'justificaciones',
      element: <GestionUnificadaJustificaciones />
    },
    {
      path: 'justificaciones/crear',
      element: <CrearJustificacion />
    },
    {
      path: 'justificaciones/mis-justificaciones',
      element: <MisJustificaciones />
    },
    // Reportes (solo secretaria/admin)
    {
      path: 'reportes/historial-completo',
      element: <HistorialCompleto />
    },
    {
      path: 'reportes/analisis',
      element: <ReportesAnalisis />
    },
    // Alfabetizadores (solo secretaria/admin)
    {
      path: 'alfabetizadores',
      element: <GestionAlfabetizadoresUnificada />
    },
    // Configuración (solo admin)
    {
      path: 'configuracion',
      element: <Configuracion />
    },
    {
      path: 'respaldos',
      element: <Respaldos />
    },
    // Panel temporal de pruebas QR (solo admin)
    {
      path: 'test-qr-manager',
      element: <TestQRManager />
    },
    {
      path: '*',
      element: <h1>Página no encontrada</h1>
    }
  ]
};

export default MainRoutes;
