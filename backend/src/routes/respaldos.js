const express = require('express');
const router = express.Router();
const RespaldoController = require('../controllers/respaldoController');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// Todas las rutas requieren autenticación de admin
router.use(authenticateToken);
router.use(requireAdmin);

// GET /api/respaldos - Listar todos los respaldos
router.get('/', RespaldoController.listarRespaldos);

// GET /api/respaldos/estadisticas - Obtener estadísticas
router.get('/estadisticas', RespaldoController.obtenerEstadisticas);

// POST /api/respaldos/crear/sql - Crear respaldo SQL
router.post('/crear/sql', RespaldoController.crearRespaldoSQL);

// POST /api/respaldos/crear/csv - Crear respaldo CSV
router.post('/crear/csv', RespaldoController.crearRespaldoCSV);

// GET /api/respaldos/descargar/:nombre - Descargar respaldo
router.get('/descargar/:nombre', RespaldoController.descargarRespaldo);

// DELETE /api/respaldos/:nombre - Eliminar respaldo
router.delete('/:nombre', RespaldoController.eliminarRespaldo);

module.exports = router;
