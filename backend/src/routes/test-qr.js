const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

/**
 * RUTAS DE PRUEBA DE QR - SOLO DESARROLLO
 * ─────────────────────────────────────────
 * ATENCIÓN: En producción (NODE_ENV=production) este router
 * devuelve 403 en todos sus endpoints. Nunca exponer sin esta
 * guardia en un entorno con datos reales.
 */

// Guardia global — bloquear en producción
router.use((req, res, next) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({
      status: 'ERROR',
      message: 'Endpoint de prueba deshabilitado en producción'
    });
  }
  next();
});

// GET /api/test-qr/health — verificar que el módulo responde
router.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Test QR API activa (solo desarrollo)',
    env: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString()
  });
});

// GET /api/test-qr/test-students — listar estudiantes de prueba con sus QR
// Requiere autenticación para no exponer datos en abierto
router.get('/test-students', authenticateToken, requireRole(['admin', 'secretaria']), async (req, res) => {
  try {
    const students = await db.query(`
      SELECT
        e.id,
        e.nombre,
        e.apellidos,
        e.grado,
        e.codigo_qr,
        e.prioridad,
        e.grupo_etnico,
        e.es_desplazado,
        e.qr_usado,
        u.email
      FROM estudiantes e
      INNER JOIN usuarios u ON e.usuario_id = u.id
      WHERE e.nombre LIKE 'Prueba %'
      ORDER BY e.id ASC
    `);

    return res.json({ status: 'SUCCESS', data: students, total: students.length });
  } catch (error) {
    console.error('Error al obtener estudiantes de prueba:', error.message);
    return res.status(500).json({ status: 'ERROR', message: 'Error interno del servidor' });
  }
});

// PATCH /api/test-qr/test-students/reset-all — resetear flag qr_usado en estudiantes de prueba
router.patch('/test-students/reset-all', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    await db.query(`
      UPDATE estudiantes SET qr_usado = 0 WHERE nombre LIKE 'Prueba %'
    `);
    return res.json({ status: 'SUCCESS', message: 'Todos los QR de prueba han sido reseteados' });
  } catch (error) {
    console.error('Error al resetear QR de prueba:', error.message);
    return res.status(500).json({ status: 'ERROR', message: 'Error interno del servidor' });
  }
});

// PATCH /api/test-qr/test-students/:id/mark-used — marcar QR de un estudiante de prueba como usado
router.patch('/test-students/:id/mark-used', authenticateToken, requireRole(['admin', 'secretaria']), async (req, res) => {
  try {
    const { id } = req.params;

    await db.query(`
      UPDATE estudiantes SET qr_usado = 1 WHERE id = ? AND nombre LIKE 'Prueba %'
    `, [id]);

    return res.json({ status: 'SUCCESS', message: 'QR marcado como usado' });
  } catch (error) {
    console.error('Error al marcar QR como usado:', error.message);
    return res.status(500).json({ status: 'ERROR', message: 'Error interno del servidor' });
  }
});

// DELETE /api/test-qr/test-students/delete-all — eliminar todos los estudiantes de prueba
// Solo accesible por admin para evitar eliminaciones accidentales
router.delete('/test-students/delete-all', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    // Eliminar en orden respetando las FK
    await db.query(`
      DELETE a FROM acudientes a
      INNER JOIN estudiantes e ON a.estudiante_id = e.id
      WHERE e.nombre LIKE 'Prueba %'
    `);

    await db.query(`
      DELETE e FROM estudiantes e WHERE e.nombre LIKE 'Prueba %'
    `);

    await db.query(`
      DELETE FROM usuarios WHERE email LIKE '%@prueba.com'
    `);

    return res.json({ status: 'SUCCESS', message: 'Todos los estudiantes de prueba han sido eliminados' });
  } catch (error) {
    console.error('Error al eliminar estudiantes de prueba:', error.message);
    return res.status(500).json({ status: 'ERROR', message: 'Error interno del servidor' });
  }
});

module.exports = router;
