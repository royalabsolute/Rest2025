/**
 * Controlador para gestión de sesiones de trabajo de alfabetizadores
 * Permite iniciar, cerrar y consultar sesiones
 */

const database = require('../config/database');
const { getColombiaDate, getColombiaDateTime } = require('../utils/dateHelper');

class SesionTrabajoController {
  
  // ========== GESTIÓN DE SESIONES PARA ALFABETIZADORES ==========

  /**
   * Iniciar nueva sesión de trabajo
   * POST /api/sesiones/iniciar
   */
  static async iniciarSesion(req, res) {
    try {
      const usuarioId = req.user.id;
      const { tipo_sesion = 'alfabetizacion' } = req.body;
      const fechaHoy = getColombiaDate();

      console.log(`📅 [SESION] Usuario ${usuarioId} iniciando sesión tipo: ${tipo_sesion}`);

      // Verificar si ya hay una sesión activa (sin hora_fin) para hoy
      const sesionActiva = await database.query(`
        SELECT id, hora_inicio 
        FROM sesiones_trabajo 
        WHERE usuario_id = ? 
        AND fecha = ? 
        AND hora_fin IS NULL
        ORDER BY hora_inicio DESC
        LIMIT 1
      `, [usuarioId, fechaHoy]);

      if (sesionActiva && sesionActiva.length > 0) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'Ya tienes una sesión activa. Ciérrala antes de iniciar una nueva.',
          data: {
            sesionActiva: sesionActiva[0]
          }
        });
      }

      // Crear nueva sesión
      const result = await database.query(`
        INSERT INTO sesiones_trabajo (usuario_id, fecha, hora_inicio, tipo_sesion)
        VALUES (?, ?, NOW(), ?)
      `, [usuarioId, fechaHoy, tipo_sesion]);

      const nuevaSesionId = result.insertId;

      // Obtener la sesión creada
      const nuevaSesion = await database.query(`
        SELECT id, usuario_id, fecha, hora_inicio, tipo_sesion
        FROM sesiones_trabajo
        WHERE id = ?
      `, [nuevaSesionId]);

      console.log(`✅ [SESION] Sesión ${nuevaSesionId} iniciada exitosamente`);

      res.status(201).json({
        status: 'SUCCESS',
        message: 'Sesión de trabajo iniciada exitosamente',
        data: {
          sesion: nuevaSesion[0]
        }
      });

    } catch (error) {
      console.error('❌ [SESION] Error iniciando sesión:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error al iniciar sesión de trabajo',
        details: error.message
      });
    }
  }

  /**
   * Cerrar sesión activa
   * PUT /api/sesiones/cerrar/:sesionId
   */
  static async cerrarSesion(req, res) {
    try {
      const usuarioId = req.user.id;
      const { sesionId } = req.params;

      console.log(`🔚 [SESION] Usuario ${usuarioId} cerrando sesión ${sesionId}`);

      // Verificar que la sesión existe y pertenece al usuario
      const sesion = await database.query(`
        SELECT id, usuario_id, hora_inicio, hora_fin
        FROM sesiones_trabajo
        WHERE id = ? AND usuario_id = ?
      `, [sesionId, usuarioId]);

      if (!sesion || sesion.length === 0) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Sesión no encontrada o no pertenece a este usuario'
        });
      }

      if (sesion[0].hora_fin !== null) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'Esta sesión ya fue cerrada'
        });
      }

      // Contar estudiantes atendidos durante la sesión (asistencias registradas)
      const estudiantesAtendidos = await database.query(`
        SELECT COUNT(DISTINCT a.estudiante_id) as total
        FROM asistencias a
        WHERE a.registrado_por = ?
        AND DATE(a.fecha) = (
          SELECT DATE(hora_inicio) FROM sesiones_trabajo WHERE id = ?
        )
      `, [usuarioId, sesionId]);

      const totalEstudiantes = estudiantesAtendidos[0]?.total || 0;

      // Cerrar la sesión y calcular horas trabajadas
      await database.query(`
        UPDATE sesiones_trabajo
        SET hora_fin = NOW(),
            total_horas = TIMESTAMPDIFF(MINUTE, hora_inicio, NOW()) / 60,
            estudiantes_atendidos = ?
        WHERE id = ?
      `, [totalEstudiantes, sesionId]);

      // Obtener la sesión actualizada
      const sesionActualizada = await database.query(`
        SELECT id, usuario_id, fecha, hora_inicio, hora_fin, total_horas, estudiantes_atendidos
        FROM sesiones_trabajo
        WHERE id = ?
      `, [sesionId]);

      console.log(`✅ [SESION] Sesión ${sesionId} cerrada. Horas: ${sesionActualizada[0].total_horas}, Estudiantes: ${totalEstudiantes}`);

      res.json({
        status: 'SUCCESS',
        message: 'Sesión cerrada exitosamente',
        data: {
          sesion: sesionActualizada[0]
        }
      });

    } catch (error) {
      console.error('❌ [SESION] Error cerrando sesión:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error al cerrar sesión de trabajo',
        details: error.message
      });
    }
  }

  /**
   * Obtener sesión activa del usuario logueado
   * GET /api/sesiones/activa
   */
  static async obtenerSesionActiva(req, res) {
    try {
      const usuarioId = req.user.id;
      const fechaHoy = getColombiaDate();

      const sesionActiva = await database.query(`
        SELECT 
          id, 
          usuario_id, 
          fecha, 
          hora_inicio, 
          tipo_sesion,
          TIMESTAMPDIFF(MINUTE, hora_inicio, NOW()) as minutos_transcurridos
        FROM sesiones_trabajo
        WHERE usuario_id = ?
        AND fecha = ?
        AND hora_fin IS NULL
        ORDER BY hora_inicio DESC
        LIMIT 1
      `, [usuarioId, fechaHoy]);

      if (!sesionActiva || sesionActiva.length === 0) {
        return res.json({
          status: 'SUCCESS',
          message: 'No hay sesión activa',
          data: {
            sesionActiva: null
          }
        });
      }

      res.json({
        status: 'SUCCESS',
        message: 'Sesión activa encontrada',
        data: {
          sesionActiva: sesionActiva[0]
        }
      });

    } catch (error) {
      console.error('❌ [SESION] Error obteniendo sesión activa:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error al obtener sesión activa',
        details: error.message
      });
    }
  }

  /**
   * Obtener mis sesiones (historial personal)
   * GET /api/sesiones/mis-sesiones
   */
  static async obtenerMisSesiones(req, res) {
    try {
      const usuarioId = req.user.id;
      const { limite = 20 } = req.query;

      const misSesiones = await database.query(`
        SELECT 
          id,
          fecha,
          hora_inicio,
          hora_fin,
          total_horas,
          estudiantes_atendidos,
          tipo_sesion,
          CASE 
            WHEN hora_fin IS NULL THEN 'ACTIVO'
            ELSE 'FINALIZADO'
          END as estado
        FROM sesiones_trabajo
        WHERE usuario_id = ?
        ORDER BY fecha DESC, hora_inicio DESC
        LIMIT ?
      `, [usuarioId, parseInt(limite)]);

      res.json({
        status: 'SUCCESS',
        message: 'Sesiones obtenidas exitosamente',
        data: {
          total: misSesiones.length,
          sesiones: misSesiones
        }
      });

    } catch (error) {
      console.error('❌ [SESION] Error obteniendo mis sesiones:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error al obtener sesiones',
        details: error.message
      });
    }
  }

  /**
   * Obtener estadísticas de mis sesiones
   * GET /api/sesiones/mis-estadisticas
   */
  static async obtenerMisEstadisticas(req, res) {
    try {
      const usuarioId = req.user.id;

      const estadisticas = await database.query(`
        SELECT 
          COUNT(*) as total_sesiones,
          COALESCE(SUM(total_horas), 0) as total_horas,
          COALESCE(SUM(estudiantes_atendidos), 0) as total_estudiantes_atendidos,
          COALESCE(AVG(total_horas), 0) as promedio_horas_por_sesion,
          COALESCE(AVG(estudiantes_atendidos), 0) as promedio_estudiantes_por_sesion
        FROM sesiones_trabajo
        WHERE usuario_id = ?
        AND hora_fin IS NOT NULL
      `, [usuarioId]);

      // Obtener asistencias registradas por el alfabetizador
      const asistenciasTotal = await database.query(`
        SELECT COUNT(*) as total
        FROM asistencias
        WHERE registrado_por = ?
      `, [usuarioId]);

      // Obtener asistencias de hoy
      const asistenciasHoy = await database.query(`
        SELECT COUNT(*) as total
        FROM asistencias
        WHERE registrado_por = ?
        AND fecha = ?
      `, [usuarioId, getColombiaDate()]);

      res.json({
        status: 'SUCCESS',
        message: 'Estadísticas obtenidas exitosamente',
        data: {
          sesiones: estadisticas[0],
          asistencias: {
            total: asistenciasTotal[0]?.total || 0,
            hoy: asistenciasHoy[0]?.total || 0
          }
        }
      });

    } catch (error) {
      console.error('❌ [SESION] Error obteniendo estadísticas:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error al obtener estadísticas',
        details: error.message
      });
    }
  }

}

module.exports = SesionTrabajoController;
