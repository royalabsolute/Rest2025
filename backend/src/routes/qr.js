const express = require('express');
const router = express.Router();
const qrController = require('../controllers/qrController');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Todas las rutas de QR requieren autenticación
router.use(authenticateToken);

// POST /api/qr/validate-attendance
// Valida un código QR y registra la asistencia del estudiante o suplente
// Rol 'alfabetizador' añadido ya que es quien opera el escáner en el comedor
router.post(
  '/validate-attendance',
  requireRole(['admin', 'secretaria', 'docente', 'alfabetizador']),
  qrController.validateQRAndRegisterAttendance
);

// POST /api/qr/register-suplente
// Registra la asistencia de un estudiante suplente (no posee código QR propio)
router.post(
  '/register-suplente',
  requireRole(['admin', 'secretaria', 'docente', 'alfabetizador']),
  qrController.registerSuplenteAttendance
);

// POST /api/qr/generate/:id
// Genera o regenera el código QR de un estudiante específico
router.post(
  '/generate/:id',
  requireRole(['admin', 'secretaria']),
  qrController.generateStudentQR
);

// GET /api/qr/student/:codigo_qr
// Consulta los datos de un estudiante por su código QR (solo lectura, sin registro)
router.get(
  '/student/:codigo_qr',
  requireRole(['admin', 'secretaria', 'docente', 'alfabetizador']),
  qrController.getStudentByQR
);

module.exports = router;
