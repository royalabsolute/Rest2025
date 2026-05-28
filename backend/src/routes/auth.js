const express = require('express');
const AuthController = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');
const {
  validateUserRegistration,
  validateLogin,
  validatePasswordReset,
  validatePasswordResetConfirm
} = require('../utils/validators');

const router = express.Router();

// Rutas públicas (no requieren autenticación)

// POST /api/auth/register - Registro de estudiante
router.post('/register', validateUserRegistration, AuthController.register);

// POST /api/auth/login - Iniciar sesión
router.post('/login', validateLogin, AuthController.login);

// POST /api/auth/forgot-password - Solicitar recuperación de contraseña
router.post('/forgot-password', validatePasswordReset, AuthController.forgotPassword);

// POST /api/auth/reset-password - Confirmar recuperación de contraseña
router.post('/reset-password', validatePasswordResetConfirm, AuthController.resetPassword);

// Rutas protegidas (requieren autenticación)

// GET /api/auth/me - Obtener información del usuario actual
router.get('/me', authenticateToken, AuthController.getProfile);

// GET /api/auth/profile - Obtener perfil del usuario actual
router.get('/profile', authenticateToken, AuthController.getProfile);

// POST /api/auth/logout - Cerrar sesión
router.post('/logout', authenticateToken, AuthController.logout);

module.exports = router;
