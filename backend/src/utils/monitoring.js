const winston = require('winston');
const path = require('path');

// Configuración de logs para monitoreo
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'restaurante-escolar-monitor' },
  transports: [
    new winston.transports.File({ 
      filename: path.join(__dirname, '../logs/error.log'), 
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    new winston.transports.File({ 
      filename: path.join(__dirname, '../logs/combined.log'),
      maxsize: 5242880,
      maxFiles: 5
    })
  ]
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

// Clase para métricas del sistema
class SystemMetrics {
  constructor() {
    this.metrics = {
      requests: {
        total: 0,
        successful: 0,
        failed: 0,
        byEndpoint: {}
      },
      users: {
        active: 0,
        loggedIn: 0,
        byRole: {}
      },
      attendance: {
        scansToday: 0,
        uniqueStudents: 0,
        peakHours: {}
      },
      performance: {
        responseTime: [],
        dbQueryTime: [],
        memoryUsage: 0,
        cpuUsage: 0
      },
      errors: {
        total: 0,
        byType: {},
        critical: 0
      }
    };
    
    this.startTime = Date.now();
    this.collectSystemMetrics();
  }

  // Registrar request HTTP
  recordRequest(endpoint, method, statusCode, responseTime) {
    this.metrics.requests.total++;
    
    if (statusCode >= 200 && statusCode < 400) {
      this.metrics.requests.successful++;
    } else {
      this.metrics.requests.failed++;
    }

    const key = `${method} ${endpoint}`;
    if (!this.metrics.requests.byEndpoint[key]) {
      this.metrics.requests.byEndpoint[key] = { count: 0, avgTime: 0 };
    }
    
    this.metrics.requests.byEndpoint[key].count++;
    this.metrics.requests.byEndpoint[key].avgTime = 
      (this.metrics.requests.byEndpoint[key].avgTime + responseTime) / 2;

    this.metrics.performance.responseTime.push(responseTime);
    if (this.metrics.performance.responseTime.length > 1000) {
      this.metrics.performance.responseTime.shift();
    }

    logger.info('Request recorded', {
      endpoint,
      method,
      statusCode,
      responseTime
    });
  }

  // Registrar escaneo QR
  recordQRScan(studentId, success = true) {
    if (success) {
      this.metrics.attendance.scansToday++;
      
      const hour = new Date().getHours();
      if (!this.metrics.attendance.peakHours[hour]) {
        this.metrics.attendance.peakHours[hour] = 0;
      }
      this.metrics.attendance.peakHours[hour]++;
    }

    logger.info('QR scan recorded', {
      studentId,
      success,
      timestamp: new Date().toISOString()
    });
  }

  // Registrar usuario activo
  recordUserActivity(userId, role) {
    this.metrics.users.active++;
    
    if (!this.metrics.users.byRole[role]) {
      this.metrics.users.byRole[role] = 0;
    }
    this.metrics.users.byRole[role]++;

    logger.info('User activity recorded', {
      userId,
      role,
      timestamp: new Date().toISOString()
    });
  }

  // Registrar error
  recordError(error, type = 'unknown', isCritical = false) {
    this.metrics.errors.total++;
    
    if (!this.metrics.errors.byType[type]) {
      this.metrics.errors.byType[type] = 0;
    }
    this.metrics.errors.byType[type]++;

    if (isCritical) {
      this.metrics.errors.critical++;
    }

    logger.error('Error recorded', {
      error: error.message,
      stack: error.stack,
      type,
      isCritical,
      timestamp: new Date().toISOString()
    });
  }

  // Recopilar métricas del sistema
  collectSystemMetrics() {
    setInterval(() => {
      const memUsage = process.memoryUsage();
      this.metrics.performance.memoryUsage = memUsage.heapUsed / 1024 / 1024; // MB
      
      // CPU usage requiere módulo adicional, simplificado aquí
      this.metrics.performance.cpuUsage = process.cpuUsage().user / 1000000; // segundos

      logger.info('System metrics collected', {
        memory: this.metrics.performance.memoryUsage,
        cpu: this.metrics.performance.cpuUsage,
        uptime: Date.now() - this.startTime
      });
    }, 30000); // Cada 30 segundos
  }

  // Obtener resumen de métricas
  getSummary() {
    const uptime = Date.now() - this.startTime;
    const avgResponseTime = this.metrics.performance.responseTime.length > 0 
      ? this.metrics.performance.responseTime.reduce((a, b) => a + b, 0) / this.metrics.performance.responseTime.length
      : 0;

    return {
      uptime: Math.floor(uptime / 1000), // segundos
      requests: {
        total: this.metrics.requests.total,
        successRate: this.metrics.requests.total > 0 
          ? (this.metrics.requests.successful / this.metrics.requests.total * 100).toFixed(2)
          : 0,
        avgResponseTime: avgResponseTime.toFixed(2)
      },
      attendance: {
        scansToday: this.metrics.attendance.scansToday,
        peakHour: this.getPeakHour()
      },
      users: {
        active: this.metrics.users.active,
        byRole: this.metrics.users.byRole
      },
      errors: {
        total: this.metrics.errors.total,
        critical: this.metrics.errors.critical,
        errorRate: this.metrics.requests.total > 0 
          ? (this.metrics.errors.total / this.metrics.requests.total * 100).toFixed(2)
          : 0
      },
      performance: {
        memoryUsage: this.metrics.performance.memoryUsage.toFixed(2),
        cpuUsage: this.metrics.performance.cpuUsage.toFixed(2)
      }
    };
  }

  // Obtener hora pico
  getPeakHour() {
    const hours = Object.keys(this.metrics.attendance.peakHours);
    if (hours.length === 0) return null;

    return hours.reduce((peak, hour) => 
      this.metrics.attendance.peakHours[hour] > this.metrics.attendance.peakHours[peak] 
        ? hour 
        : peak
    );
  }

  // Generar reporte diario
  generateDailyReport() {
    const summary = this.getSummary();
    const report = {
      date: new Date().toISOString().split('T')[0],
      summary,
      details: {
        topEndpoints: this.getTopEndpoints(),
        errorsByType: this.metrics.errors.byType,
        hourlyActivity: this.metrics.attendance.peakHours
      }
    };

    logger.info('Daily report generated', report);
    return report;
  }

  // Obtener endpoints más utilizados
  getTopEndpoints(limit = 10) {
    return Object.entries(this.metrics.requests.byEndpoint)
      .sort(([,a], [,b]) => b.count - a.count)
      .slice(0, limit)
      .map(([endpoint, data]) => ({
        endpoint,
        requests: data.count,
        avgTime: data.avgTime.toFixed(2)
      }));
  }

  // Resetear métricas diarias
  resetDailyMetrics() {
    this.metrics.attendance.scansToday = 0;
    this.metrics.attendance.peakHours = {};
    this.metrics.users.active = 0;
    this.metrics.users.byRole = {};
    
    logger.info('Daily metrics reset');
  }

  // Verificar alertas
  checkAlerts() {
    const alerts = [];
    const summary = this.getSummary();

    // Alert por alto uso de memoria
    if (this.metrics.performance.memoryUsage > 500) { // 500MB
      alerts.push({
        type: 'high_memory',
        message: `Alto uso de memoria: ${this.metrics.performance.memoryUsage.toFixed(2)}MB`,
        severity: 'warning'
      });
    }

    // Alert por alta tasa de errores
    if (parseFloat(summary.errors.errorRate) > 5) { // >5%
      alerts.push({
        type: 'high_error_rate',
        message: `Alta tasa de errores: ${summary.errors.errorRate}%`,
        severity: 'critical'
      });
    }

    // Alert por tiempo de respuesta alto
    if (parseFloat(summary.requests.avgResponseTime) > 2000) { // >2s
      alerts.push({
        type: 'slow_response',
        message: `Tiempo de respuesta alto: ${summary.requests.avgResponseTime}ms`,
        severity: 'warning'
      });
    }

    // Alert por errores críticos
    if (this.metrics.errors.critical > 0) {
      alerts.push({
        type: 'critical_errors',
        message: `${this.metrics.errors.critical} errores críticos detectados`,
        severity: 'critical'
      });
    }

    if (alerts.length > 0) {
      logger.warn('Alerts detected', { alerts });
    }

    return alerts;
  }
}

// Instancia global de métricas
const metrics = new SystemMetrics();

// Middleware para Express
const metricsMiddleware = (req, res, next) => {
  const startTime = Date.now();
  
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    metrics.recordRequest(
      req.route ? req.route.path : req.path,
      req.method,
      res.statusCode,
      responseTime
    );
  });
  
  next();
};

// Programar tareas de mantenimiento
setInterval(() => {
  metrics.checkAlerts();
}, 60000); // Cada minuto

// Resetear métricas diarias a medianoche
setInterval(() => {
  const now = new Date();
  if (now.getHours() === 0 && now.getMinutes() === 0) {
    metrics.resetDailyMetrics();
  }
}, 60000); // Verificar cada minuto

module.exports = {
  metrics,
  metricsMiddleware,
  logger
};
