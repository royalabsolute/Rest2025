/**
 * Middleware para estandarizar respuestas API
 * Proporciona métodos consistentes para respuestas exitosas y de error
 */

const standardResponse = (req, res, next) => {
  // Método para respuestas exitosas
  res.success = (data = null, message = 'Operación exitosa', statusCode = 200) => {
    const response = {
      success: true,
      message,
      data,
      timestamp: new Date().toISOString(),
      path: req.originalUrl
    };

    return res.status(statusCode).json(response);
  };

  // Método para respuestas de error
  res.error = (message = 'Error interno del servidor', statusCode = 500, errors = null) => {
    const response = {
      success: false,
      message,
      data: null,
      errors,
      timestamp: new Date().toISOString(),
      path: req.originalUrl
    };

    // En desarrollo, incluir más detalles del error
    if (process.env.NODE_ENV === 'development' && errors) {
      response.debug = errors;
    }

    return res.status(statusCode).json(response);
  };

  // Método para respuestas con paginación
  res.paginated = (data, pagination, message = 'Datos obtenidos exitosamente') => {
    const response = {
      success: true,
      message,
      data,
      pagination: {
        currentPage: pagination.page || 1,
        totalPages: pagination.totalPages || 1,
        totalItems: pagination.totalItems || 0,
        itemsPerPage: pagination.limit || 10,
        hasNext: pagination.hasNext || false,
        hasPrev: pagination.hasPrev || false
      },
      timestamp: new Date().toISOString(),
      path: req.originalUrl
    };

    return res.status(200).json(response);
  };

  // Método para respuestas de validación
  res.validation = (errors, message = 'Errores de validación') => {
    const response = {
      success: false,
      message,
      data: null,
      errors: Array.isArray(errors) ? errors : [errors],
      timestamp: new Date().toISOString(),
      path: req.originalUrl
    };

    return res.status(400).json(response);
  };

  next();
};

// Middleware global para manejo de errores no capturados
const globalErrorHandler = (err, req, res, next) => {
  console.error('🔥 Error no capturado:', err.message);
  console.error('🔥 Stack trace:', err.stack);

  // Error de validación de JWT
  if (err.name === 'JsonWebTokenError') {
    return res.error('Token de autenticación inválido', 401);
  }

  // Token expirado
  if (err.name === 'TokenExpiredError') {
    return res.error('Token de autenticación expirado', 401);
  }

  // Error de validación
  if (err.name === 'ValidationError') {
    return res.validation(err.errors, 'Errores de validación');
  }

  // Error de base de datos
  if (err.code && err.code.startsWith('ER_')) {
    let message = 'Error de base de datos';
    
    switch (err.code) {
      case 'ER_DUP_ENTRY':
        message = 'Ya existe un registro con esos datos';
        break;
      case 'ER_NO_REFERENCED_ROW_2':
        message = 'Referencia inválida en los datos';
        break;
      case 'ER_ROW_IS_REFERENCED_2':
        message = 'No se puede eliminar, el registro está en uso';
        break;
    }

    return res.error(message, 400);
  }

  // Error genérico
  return res.error(
    process.env.NODE_ENV === 'production' 
      ? 'Error interno del servidor' 
      : err.message,
    500,
    process.env.NODE_ENV === 'development' ? err.stack : null
  );
};

// Middleware para rutas no encontradas
const notFoundHandler = (req, res) => {
  // Si es una solicitud de API
  if (req.path.startsWith('/api/')) {
    return res.error('Endpoint no encontrado', 404);
  }

  // Si es una solicitud de archivo estático, silenciar el error
  if (req.path.match(/\.(js|css|png|jpg|jpeg|gif|ico|svg)$/i)) {
    return res.status(404).end();
  }

  // Para otras rutas, devolver error
  return res.error('Ruta no encontrada', 404);
};

module.exports = {
  standardResponse,
  globalErrorHandler,
  notFoundHandler
};