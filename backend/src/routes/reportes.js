const express = require('express');
const router = express.Router();
const reportesController = require('../controllers/reportesController');
const { authenticateToken, requireSecretaryOrAdmin } = require('../middleware/auth');

// Solo secretarias y admins pueden acceder a reportes
router.use(authenticateToken);
router.use(requireSecretaryOrAdmin);

// Rutas para reportes (solo secretaria/admin)
router.get('/diario', reportesController.getReporteDiario);
router.get('/mensual', reportesController.getReporteMensual);
router.get('/estadisticas', reportesController.getEstadisticas);
router.get('/estadisticas-generales', reportesController.getEstadisticasGenerales);
router.get('/tendencias', reportesController.getTendencias);

// RUTAS TEMPORALES PARA DEBUG - SIN AUTENTICACIÓN
router.get('/debug-diario', reportesController.getReporteDiario);
router.get('/debug-mensual', reportesController.getReporteMensual);
router.get('/debug-estadisticas', reportesController.getEstadisticas);
router.get('/debug-estadisticas-generales', reportesController.getEstadisticasGenerales);
router.get('/debug-tendencias', reportesController.getTendencias);

module.exports = router;
