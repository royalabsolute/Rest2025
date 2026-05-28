const express = require('express');
const router = express.Router();
const database = require('../config/database');
const AdminController = require('../controllers/adminController');

// Endpoint para estadísticas del dashboard de admin
router.get('/admin-dashboard-stats', AdminController.getDashboardStats);

// Endpoint para actividades recientes
router.get('/recent-activities', async (req, res) => {
  try {
    console.log('📋 Obteniendo actividades recientes...');

    const activities = await database.query(`
      SELECT 
        activity_type,
        description,
        user_role,
        created_at,
        TIMESTAMPDIFF(MINUTE, created_at, NOW()) as minutes_ago
      FROM system_activities
      ORDER BY created_at DESC
      LIMIT 10
    `);

    const formattedActivities = activities.map(activity => {
      let timeText;
      if (activity.minutes_ago < 1) {
        timeText = 'Hace menos de 1 minuto';
      } else if (activity.minutes_ago < 60) {
        timeText = `Hace ${activity.minutes_ago} minuto${activity.minutes_ago !== 1 ? 's' : ''}`;
      } else {
        const hours = Math.floor(activity.minutes_ago / 60);
        timeText = `Hace ${hours} hora${hours !== 1 ? 's' : ''}`;
      }

      return {
        text: activity.description,
        time: timeText,
        type: activity.activity_type
      };
    });

    console.log('📋 Actividades formateadas:', formattedActivities.length);

    res.json({
      status: 'SUCCESS',
      data: formattedActivities
    });

  } catch (error) {
    console.error('❌ Error obteniendo actividades recientes:', error);
    res.status(500).json({
      status: 'ERROR',
      message: 'Error interno del servidor'
    });
  }
});

// Endpoint para estado del sistema
router.get('/system-status', async (req, res) => {
  try {
    console.log('🔧 Obteniendo estado del sistema...');

    // Obtener configuración del sistema
    const configs = await database.query(
      'SELECT config_key, config_value FROM system_config'
    );

    const configMap = {};
    configs.forEach(config => {
      configMap[config.config_key] = config.config_value;
    });

    // Verificar estado de la base de datos
    let dbStatus = 'Conectada'; // Por defecto asumimos que está conectada ya que llegamos hasta aquí
    try {
      await database.query('SELECT 1 as test');
    } catch (dbError) {
      console.error('❌ Error en prueba DB:', dbError);
      dbStatus = 'Error';
    }

    // Formatear última copia de seguridad
    const lastBackup = configMap.last_backup 
      ? new Date(configMap.last_backup).toLocaleString('es-ES')
      : 'No disponible';

    const systemStatus = {
      systemStatus: 'Operativo',
      serverStatus: 'Online',
      databaseStatus: dbStatus,
      lastBackup: lastBackup
    };

    console.log('🔧 Estado del sistema:', systemStatus);

    res.json({
      status: 'SUCCESS',
      data: systemStatus
    });

  } catch (error) {
    console.error('❌ Error obteniendo estado del sistema:', error);
    res.status(500).json({
      status: 'ERROR',
      message: 'Error interno del servidor'
    });
  }
});

// Función auxiliar para registrar actividades del sistema
router.post('/log-activity', async (req, res) => {
  try {
    const { activity_type, description, user_id, user_role, metadata } = req.body;

    await database.query(
      'INSERT INTO system_activities (activity_type, description, user_id, user_role, metadata) VALUES (?, ?, ?, ?, ?)',
      [activity_type, description, user_id || null, user_role || 'system', JSON.stringify(metadata || {})]
    );

    console.log('📝 Actividad registrada:', { activity_type, description });

    res.json({
      status: 'SUCCESS',
      message: 'Actividad registrada exitosamente'
    });

  } catch (error) {
    console.error('❌ Error registrando actividad:', error);
    res.status(500).json({
      status: 'ERROR',
      message: 'Error interno del servidor'
    });
  }
});

module.exports = router;
