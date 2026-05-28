const jwt = require('jsonwebtoken');
const database = require('../config/database');

// Middleware para verificar token JWT
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN
    


    if (!token) {
      console.log('❌ No hay token en la solicitud');
      return res.status(401).json({
        status: 'ERROR',
        message: 'Token de acceso requerido'
      });
    }

    // Verificar token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    
    // Buscar usuario en la base de datos
    const users = await database.query(
      'SELECT id, email, matricula, rol, estado FROM usuarios WHERE id = ?',
      [decoded.userId]
    );
    


    if (users.length === 0) {
      return res.status(401).json({
        status: 'ERROR',
        message: 'Usuario no encontrado'
      });
    }

    // Verificar que el usuario esté validado
    if (users[0].estado !== 'validado') {
      return res.status(403).json({
        status: 'ERROR',
        message: 'Usuario no validado. Contacte con secretaría.'
      });
    }

    // Agregar información del usuario al request
    req.user = users[0];

    next();

  } catch (error) {
    console.error('Error en autenticación:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        status: 'ERROR',
        message: 'Token inválido'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        status: 'ERROR',
        message: 'Token expirado'
      });
    }

    return res.status(500).json({
      status: 'ERROR',
      message: 'Error interno del servidor'
    });
  }
};

// Middleware para verificar roles específicos
const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        status: 'ERROR',
        message: 'Usuario no autenticado'
      });
    }

    if (!allowedRoles.includes(req.user.rol)) {
      return res.status(403).json({
        status: 'ERROR',
        message: `Acceso denegado. Se requiere uno de los siguientes roles: ${allowedRoles.join(', ')}`
      });
    }

    next();
  };
};

// Middleware para verificar que sea estudiante
const requireStudent = requireRole(['estudiante']);

// Middleware para verificar que sea alfabetizador o docente
const requireTeacher = requireRole(['alfabetizador', 'docente']);

// Middleware para verificar que sea alfabetizador, docente o admin (para asistencia)
const requireTeacherOrAdmin = requireRole(['alfabetizador', 'docente', 'admin']);

// Middleware para verificar que sea secretaria
const requireSecretary = requireRole(['secretaria']);

// Middleware para verificar que sea coordinador de convivencia
const requireCoordinador = requireRole(['coordinador_convivencia']);

// Middleware para verificar que sea admin
const requireAdmin = requireRole(['admin']);

// Middleware para verificar que sea secretaria o admin
const requireSecretaryOrAdmin = requireRole(['secretaria', 'admin']);

// Middleware para verificar que sea coordinador, secretaria o admin
const requireCoordinadorOrAdmin = requireRole(['coordinador_convivencia', 'secretaria', 'admin']);

// Middleware para verificar que tenga permisos de gestión (coordinador, secretaria o admin)
const requireManagementRole = requireRole(['coordinador_convivencia', 'secretaria', 'admin']);

module.exports = {
  authenticateToken,
  requireRole,
  requireStudent,
  requireTeacher,
  requireTeacherOrAdmin,
  requireSecretary,
  requireCoordinador,
  requireAdmin,
  requireSecretaryOrAdmin,
  requireCoordinadorOrAdmin,
  requireManagementRole
};
