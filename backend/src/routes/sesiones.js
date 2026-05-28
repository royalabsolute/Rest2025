/**
 * Rutas para gestión de sesiones de trabajo de alfabetizadores
 */

const express = require('express');
const router = express.Router();
const SesionTrabajoController = require('../controllers/sesionTrabajoController');
const { authenticateToken, requireTeacher } = require('../middleware/auth');

// Middleware: Todas las rutas requieren autenticación y rol de alfabetizador/docente
router.use(authenticateToken);
router.use(requireTeacher);

// ========== RUTAS PARA ALFABETIZADORES ==========

/**
 * POST /api/sesiones/iniciar
 * Iniciar nueva sesión de trabajo
 * Acceso: alfabetizador, docente
 */
router.post('/iniciar', SesionTrabajoController.iniciarSesion);

/**
 * PUT /api/sesiones/cerrar/:sesionId
 * Cerrar sesión activa
 * Acceso: alfabetizador, docente
 */
router.put('/cerrar/:sesionId', SesionTrabajoController.cerrarSesion);

/**
 * GET /api/sesiones/activa
 * Obtener sesión activa del usuario logueado
 * Acceso: alfabetizador, docente
 */
router.get('/activa', SesionTrabajoController.obtenerSesionActiva);

/**
 * GET /api/sesiones/mis-sesiones
 * Obtener historial de sesiones del usuario logueado
 * Acceso: alfabetizador, docente
 */
router.get('/mis-sesiones', SesionTrabajoController.obtenerMisSesiones);

/**
 * GET /api/sesiones/mis-estadisticas
 * Obtener estadísticas personales de sesiones y asistencias
 * Acceso: alfabetizador, docente
 */
router.get('/mis-estadisticas', SesionTrabajoController.obtenerMisEstadisticas);

module.exports = router;
