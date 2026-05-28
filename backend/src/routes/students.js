const express = require('express');
const StudentController = require('../controllers/studentController');
const { 
  authenticateToken, 
  requireStudent, 
  requireTeacherOrAdmin,
  requireSecretaryOrAdmin 
} = require('../middleware/auth');
const { uploadProfilePhoto } = require('../middleware/upload');

const router = express.Router();

// ========== RUTAS EXCLUSIVAS PARA ESTUDIANTES ==========

// GET /api/students/my-profile - Obtener mi perfil (solo estudiantes)
router.get('/my-profile', authenticateToken, requireStudent, StudentController.getMyProfile);

// PUT /api/students/my-profile - Actualizar mi perfil (solo estudiantes)
router.put('/my-profile', authenticateToken, requireStudent, StudentController.updateMyProfile);

// POST /api/students/upload-photo - Subir foto de perfil (solo estudiantes)
router.post('/upload-photo', authenticateToken, requireStudent, uploadProfilePhoto, StudentController.uploadProfilePhoto);

// POST /api/students/generate-qr - Generar nuevo código QR (solo estudiantes)
router.post('/generate-qr', authenticateToken, requireStudent, StudentController.generateMyQR);

// GET /api/students/my-attendance - Obtener mis asistencias (solo estudiantes)
router.get('/my-attendance', authenticateToken, requireStudent, StudentController.getMyAttendance);

// GET /api/students/my-justifications - Obtener mis justificaciones (solo estudiantes)
router.get('/my-justifications', authenticateToken, requireStudent, StudentController.getMyJustifications);

// POST /api/students/justifications - Crear justificación (solo estudiantes)
router.post('/justifications', authenticateToken, requireStudent, StudentController.createJustification);

// ========== RUTAS EXCLUSIVAS PARA DOCENTES/ALFABETIZADORES/ADMIN ==========

// GET /api/students - Obtener estudiantes validados (docentes/alfabetizadores/admin)
router.get('/', authenticateToken, requireTeacherOrAdmin, StudentController.getAllStudents);

// GET /api/students/search - Buscar estudiantes (docentes/alfabetizadores/admin)
router.get('/search', authenticateToken, requireTeacherOrAdmin, StudentController.searchStudents);

// GET /api/students/barcode/:barcode - Buscar por código QR (docentes/alfabetizadores/admin)
router.get('/barcode/:barcode', authenticateToken, requireTeacherOrAdmin, StudentController.findByBarcode);

// POST /api/students/attendance - Registrar asistencia (docentes/alfabetizadores/admin)
router.post('/attendance', authenticateToken, requireTeacherOrAdmin, StudentController.registerAttendance);

// ✅ NUEVO: POST /api/students/attendance/reject - Rechazar asistencia (docentes/alfabetizadores/admin)
router.post('/attendance/reject', authenticateToken, requireTeacherOrAdmin, StudentController.rejectAttendance);

// GET /api/students/attendance/today - Ver asistencias del día (docentes/alfabetizadores/admin)
router.get('/attendance/today', authenticateToken, requireTeacherOrAdmin, StudentController.getTodayAttendance);

// GET /api/students/stats/today - Estadísticas básicas del día (docentes/alfabetizadores/admin)
router.get('/stats/today', authenticateToken, requireTeacherOrAdmin, StudentController.getTodayStats);

// ========== NUEVAS RUTAS PARA SISTEMA DE ASISTENCIA ==========

// GET /api/students/suplentes - Obtener lista de estudiantes suplentes
router.get('/suplentes', authenticateToken, requireTeacherOrAdmin, StudentController.getSuplentes);

// GET /api/students/suplentes-con-estadisticas - Obtener suplentes con estadísticas (solo admin/secretaria)
router.get('/suplentes-con-estadisticas', authenticateToken, requireSecretaryOrAdmin, StudentController.getSuplentesConEstadisticas);

// GET /api/students/suplentes-historial - Obtener suplentes para historial (solo admin/secretaria)
router.get('/suplentes-historial', authenticateToken, requireSecretaryOrAdmin, StudentController.getAllSuplentesParaHistorial);

// GET /api/students/suplentes/attendances - Obtener historial de asistencias de suplentes
router.get('/suplentes/attendances', authenticateToken, requireTeacherOrAdmin, StudentController.getSuplenteAttendances);

// POST /api/students/suplentes - Registrar nuevo estudiante suplente
router.post('/suplentes', authenticateToken, requireTeacherOrAdmin, StudentController.registerSuplente);

// POST /api/students/suplentes/attendance - Registrar asistencia de suplente
router.post('/suplentes/attendance', authenticateToken, requireTeacherOrAdmin, StudentController.registerSuplenteAttendance);

// PUT /api/students/suplentes/:id - Editar estudiante suplente
router.put('/suplentes/:id', authenticateToken, requireTeacherOrAdmin, StudentController.updateSuplente);

// DELETE /api/students/suplentes/:id - Eliminar estudiante suplente
router.delete('/suplentes/:id', authenticateToken, requireTeacherOrAdmin, StudentController.deleteSuplente);

// GET /api/students/historial-completo - Historial completo con estadísticas
router.get('/historial-completo', authenticateToken, requireTeacherOrAdmin, StudentController.getHistorialCompleto);

// GET /api/students/find-by-code/:codigo - Buscar estudiante por código QR o matrícula
router.get('/find-by-code/:codigo', authenticateToken, requireTeacherOrAdmin, StudentController.findStudentByCode);

// ========== RUTA TEMPORAL PARA PRUEBAS (SIN AUTENTICACIÓN) ==========
// GET /api/students/test-barcode/:barcode - Buscar por código QR para pruebas (temporal sin auth)
router.get('/test-barcode/:barcode', StudentController.findByBarcode);

module.exports = router;
