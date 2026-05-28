const { body, validationResult } = require('express-validator');

// Middleware para manejar errores de validación
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log('❌ ERRORES DE VALIDACIÓN DETALLADOS:');
    errors.array().forEach(error => {
      console.log(`   - Campo: ${error.param}`);
      console.log(`   - Valor: ${error.value}`);
      console.log(`   - Error: ${error.msg}`);
      console.log('   ---');
    });
    
    return res.status(400).json({
      status: 'ERROR',
      message: 'Errores de validación',
      errors: errors.array(),
      details: errors.array().map(err => `${err.param}: ${err.msg}`)
    });
  }
  next();
};

// Validación para login
const validateLogin = [
  body('email_or_matricula')
    .notEmpty()
    .withMessage('Email o matrícula es requerido'),
  
  body('password')
    .notEmpty()
    .withMessage('La contraseña es requerida'),
  
  handleValidationErrors
];

// Validación para registro simplificada
const validateUserRegistration = [
  body('email')
    .isEmail()
    .withMessage('Formato de email inválido')
    .normalizeEmail(),
  
  body('password')
    .isLength({ min: 6 })
    .withMessage('La contraseña debe tener al menos 6 caracteres'),
  
  body('matricula')
    .notEmpty()
    .withMessage('La matrícula es requerida')
    .isLength({ min: 1, max: 100 })
    .withMessage('La matrícula debe tener entre 1 y 100 caracteres'),
  
  body('nombre')
    .notEmpty()
    .withMessage('El nombre es requerido')
    .isLength({ min: 1, max: 100 })
    .withMessage('El nombre debe tener entre 1 y 100 caracteres'),
  
  body('apellidos')
    .notEmpty()
    .withMessage('Los apellidos son requeridos')
    .isLength({ min: 1, max: 100 })
    .withMessage('Los apellidos deben tener entre 1 y 100 caracteres'),
  
  body('telefono')
    .optional()
    .isLength({ min: 7, max: 15 })
    .withMessage('El teléfono debe tener entre 7 y 15 dígitos'),
  
  // Campos opcionales adicionales
  body('fecha_nacimiento').optional(),
  body('grado').optional(),
  body('jornada').optional(),
  body('estrato').optional(),
  body('acudiente_nombre').optional(),
  body('acudiente_apellidos').optional(),
  body('acudiente_cedula').optional(),
  body('acudiente_telefono').optional(),
  body('acudiente_email').optional(),
  
  handleValidationErrors
];

// Validación para recuperación de contraseña
const validatePasswordReset = [
  body('email')
    .isEmail()
    .withMessage('Email inválido')
    .normalizeEmail(),
  
  handleValidationErrors
];

// Validación para confirmación de recuperación de contraseña
const validatePasswordResetConfirm = [
  body('token')
    .notEmpty()
    .withMessage('Token requerido'),
  
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('La nueva contraseña debe tener al menos 6 caracteres'),
  
  handleValidationErrors
];

module.exports = {
  validateLogin,
  validateUserRegistration,
  validatePasswordReset,
  validatePasswordResetConfirm
};
