const express = require('express');
const AdminController = require('../controllers/adminController');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Todas las rutas requieren autenticación y rol de admin
router.use(authenticateToken);
router.use(requireAdmin);

// ========== DASHBOARD STATS ==========

// GET /api/admin/dashboard-stats - Estadísticas para el dashboard
router.get('/dashboard-stats', AdminController.getDashboardStats);

// ========== BÚSQUEDA OPTIMIZADA ==========

// GET /api/admin/users/search - Búsqueda optimizada con paginación
router.get('/users/search', AdminController.searchUsers);

// ========== CRUD DE USUARIOS ==========

// GET /api/admin/users - Obtener todos los usuarios
router.get('/users', AdminController.getAllUsers);

// GET /api/admin/users/:userId - Obtener usuario por ID con toda su información
router.get('/users/:userId', AdminController.getUserById);

// POST /api/admin/users - Crear usuario manualmente
router.post('/users', AdminController.createUser);

// PUT /api/admin/users/:userId - Actualizar usuario
router.put('/users/:userId', AdminController.updateUser);

// DELETE /api/admin/users/:userId - Eliminar usuario
router.delete('/users/:userId', AdminController.deleteUser);

// ========== GESTIÓN DE ESTUDIANTES ==========

// GET /api/admin/students - Obtener estudiantes con filtros
router.get('/students', AdminController.getStudentsByStatus);

// GET /api/admin/students/:studentId/complete - Información completa del estudiante
router.get('/students/:studentId/complete', AdminController.getStudentComplete);

// PUT /api/admin/students/:studentId/validate - Validar estudiante
router.put('/students/:studentId/validate', AdminController.validateStudent);

// PUT /api/admin/students/:studentId/reject - Rechazar estudiante
router.put('/students/:studentId/reject', AdminController.rejectStudent);

// ========== GESTIÓN MASIVA ==========

// POST /api/admin/reset-all-passwords - Reiniciar todas las contraseñas
router.post('/reset-all-passwords', AdminController.resetAllPasswords);

// POST /api/admin/regenerate-all-barcodes - Regenerar todos los códigos de barras
router.post('/regenerate-all-barcodes', AdminController.regenerateAllBarcodes);

// ========== GESTIÓN DE BASE DE DATOS ==========

// GET /api/admin/export/students - Exportar datos de estudiantes
router.get('/export/students', AdminController.exportStudentsData);

// GET /api/admin/export/config - Exportar configuraciones
router.get('/export/config', AdminController.exportDatabaseConfig);

// ========== JUSTIFICACIONES ==========

// GET /api/admin/justifications - Obtener todas las justificaciones
router.get('/justifications', AdminController.getAllJustifications);

// PUT /api/admin/justifications/:justificationId/approve - Aprobar justificación
router.put('/justifications/:justificationId/approve', async (req, res) => {
  try {
    const justificacionesController = require('../controllers/justificacionesController');
    req.params.id = req.params.justificationId;
    await justificacionesController.aprobar(req, res);
  } catch (error) {
    res.status(500).json({ status: 'ERROR', message: error.message });
  }
});

// PUT /api/admin/justifications/:justificationId/reject - Rechazar justificación
router.put('/justifications/:justificationId/reject', async (req, res) => {
  try {
    const justificacionesController = require('../controllers/justificacionesController');
    req.params.id = req.params.justificationId;
    await justificacionesController.rechazar(req, res);
  } catch (error) {
    res.status(500).json({ status: 'ERROR', message: error.message });
  }
});

// DELETE /api/admin/justifications/:justificationId - Eliminar justificación
router.delete('/justifications/:justificationId', AdminController.deleteJustification);

// ========== AUDITORÍA ==========

// GET /api/admin/audit-log - Obtener registro de auditoría
router.get('/audit-log', AdminController.getAuditLog);

// ========== ESTADÍSTICAS ==========

// GET /api/admin/statistics - Estadísticas generales del sistema
router.get('/statistics', AdminController.getGeneralStatistics);

// ========== GESTIÓN UNIFICADA DE ALFABETIZADORES (ADMIN) ==========

// GET /api/admin/alfabetizadores - Lista completa de alfabetizadores con opción de eliminar
router.get('/alfabetizadores', AdminController.getAlfabetizadoresCompleto);

// DELETE /api/admin/alfabetizadores/:alfabetizadorId - Eliminar alfabetizador completo
router.delete('/alfabetizadores/:alfabetizadorId', AdminController.eliminarAlfabetizador);

// GET /api/admin/alfabetizadores/:alfabetizadorId/sesiones - Sesiones de un alfabetizador
router.get('/alfabetizadores/:alfabetizadorId/sesiones', AdminController.getSesionesAlfabetizador);

// GET /api/admin/alfabetizadores/:alfabetizadorId/export - Exportar datos a CSV
router.get('/alfabetizadores/:alfabetizadorId/export', AdminController.exportarDatosAlfabetizador);

// ========== GESTIÓN MANUAL DE SESIONES DE TRABAJO ==========

// POST /api/admin/alfabetizadores/:alfabetizadorId/sesiones/close - Cerrar sesión activa manualmente
router.post('/alfabetizadores/:alfabetizadorId/sesiones/close', AdminController.cerrarSesionManual);

// GET /api/admin/sesiones-trabajo/activas - Ver todas las sesiones activas
router.get('/sesiones-trabajo/activas', AdminController.getSesionesActivas);

// ========== CREACIÓN COMPLETA DE USUARIOS ==========

// POST /api/admin/usuarios/crear-completo - Crear usuario con todos los campos y cualquier rol
router.post('/usuarios/crear-completo', AdminController.crearUsuarioCompleto);

module.exports = router;
