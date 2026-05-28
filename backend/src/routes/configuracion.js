// routes/configuracion.js
const express = require('express');
const router = express.Router();
const ConfigController = require('../controllers/configController');
const { authenticateToken } = require('../middleware/auth');

// Rutas públicas (no requieren autenticación)
router.get('/institucion', ConfigController.obtenerConfiguracion);
router.get('/cupos/estadisticas', ConfigController.obtenerEstadisticasCupos);

// Rutas protegidas (requieren autenticación de admin)
router.put('/institucion', authenticateToken, ConfigController.actualizarConfiguracion);
router.put('/cupos/limite', authenticateToken, ConfigController.actualizarLimiteCupos);

module.exports = router;
