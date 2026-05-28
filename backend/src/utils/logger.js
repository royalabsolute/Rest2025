const winston = require('winston');
const path = require('path');

// Crear directorio de logs si no existe
const fs = require('fs');
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Configuración de formato personalizado
const customFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss'
  }),
  winston.format.errors({ stack: true }),
  winston.format.printf(({ level, message, timestamp, stack, ...meta }) => {
    let log = `${timestamp} [${level.toUpperCase()}]: ${message}`;
    
    // Añadir stack trace si existe
    if (stack) {
      log += `\n${stack}`;
    }
    
    // Añadir metadata si existe
    if (Object.keys(meta).length > 0) {
      log += `\nMeta: ${JSON.stringify(meta, null, 2)}`;
    }
    
    return log;
  })
);

// Crear logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: customFormat,
  defaultMeta: { 
    service: 'restaurante-escolar-backend',
    version: '1.0.0'
  },
  transports: [
    // Archivo para errores
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      maxsize: 10 * 1024 * 1024, // 10MB
      maxFiles: 5
    }),
    
    // Archivo para todos los logs
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
      maxsize: 10 * 1024 * 1024, // 10MB
      maxFiles: 5
    }),
    
    // Archivo rotativo diario
    new winston.transports.DailyRotateFile({
      filename: path.join(logsDir, 'app-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '14d'
    })
  ],
  
  // Manejo de excepciones no capturadas
  exceptionHandlers: [
    new winston.transports.File({ 
      filename: path.join(logsDir, 'exceptions.log') 
    })
  ],
  
  // Manejo de rechazos de promesas no capturadas
  rejectionHandlers: [
    new winston.transports.File({ 
      filename: path.join(logsDir, 'rejections.log') 
    })
  ]
});

// En desarrollo, también logear a consola
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    )
  }));
}

// Funciones de utilidad para logging específico
const loggers = {
  // Logger general
  info: (message, meta = {}) => logger.info(message, meta),
  warn: (message, meta = {}) => logger.warn(message, meta),
  error: (message, meta = {}) => logger.error(message, meta),
  debug: (message, meta = {}) => logger.debug(message, meta),
  
  // Logger específico para autenticación
  auth: {
    login: (user, ip) => logger.info('Login exitoso', { 
      userId: user.id, 
      email: user.email, 
      rol: user.rol, 
      ip 
    }),
    logout: (userId, ip) => logger.info('Logout', { userId, ip }),
    failed: (email, ip, reason) => logger.warn('Login fallido', { 
      email, 
      ip, 
      reason 
    }),
    register: (user) => logger.info('Registro de usuario', { 
      userId: user.id, 
      email: user.email, 
      rol: user.rol 
    })
  },
  
  // Logger para base de datos
  db: {
    query: (sql, duration) => logger.debug('Query ejecutada', { 
      sql: sql.substring(0, 100), 
      duration: `${duration}ms` 
    }),
    error: (error, sql) => logger.error('Error de base de datos', { 
      error: error.message, 
      sql: sql?.substring(0, 100),
      stack: error.stack
    }),
    connection: () => logger.info('Conexión a base de datos establecida'),
    disconnection: () => logger.info('Conexión a base de datos cerrada')
  },
  
  // Logger para API
  api: {
    request: (req) => logger.info('API Request', {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      userId: req.user?.id
    }),
    response: (req, res, duration) => logger.info('API Response', {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      duration: `${duration}ms`,
      userId: req.user?.id
    }),
    error: (req, error) => logger.error('API Error', {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      error: error.message,
      stack: error.stack,
      userId: req.user?.id
    })
  },
  
  // Logger para asistencia
  attendance: {
    register: (estudiante, registrador, metodo) => logger.info('Asistencia registrada', {
      estudianteId: estudiante.id,
      estudianteNombre: `${estudiante.nombre} ${estudiante.apellidos}`,
      registradoPor: registrador.id,
      metodo
    }),
    qr: (codigoQR, estudiante) => logger.info('QR validado', {
      codigoQR,
      estudianteId: estudiante?.id,
      estudianteNombre: estudiante ? `${estudiante.nombre} ${estudiante.apellidos}` : 'No encontrado'
    })
  },
  
  // Logger para seguridad
  security: {
    rateLimit: (ip, endpoint) => logger.warn('Rate limit excedido', { ip, endpoint }),
    invalidToken: (token, ip) => logger.warn('Token inválido', { 
      token: token?.substring(0, 10) + '...', 
      ip 
    }),
    suspiciousActivity: (activity, userId, ip) => logger.error('Actividad sospechosa', {
      activity,
      userId,
      ip
    })
  }
};

module.exports = loggers;
