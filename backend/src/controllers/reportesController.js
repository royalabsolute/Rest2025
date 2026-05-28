const database = require('../config/database');
const { getColombiaDate, getColombiaDateTime, isWeekend } = require('../utils/dateHelper');

const reportesController = {
  // Reporte diario de asistencia
  getReporteDiario: async (req, res) => {
    try {
      const { fecha } = req.query;
      const fechaConsulta = fecha || getColombiaDate();

      // Si es fin de semana, retornar directamente inasistencias vacías y estadísticas en cero/vacías
      if (isWeekend(fechaConsulta)) {
        return res.json({
          status: 'SUCCESS',
          message: 'Día de fin de semana. No se reportan inasistencias.',
          data: {
            fecha: fechaConsulta,
            resumen: { estudiantes_asistieron: 0, total_estudiantes: 0, porcentaje_asistencia: 0, limite_cupos_restaurante: 270 },
            por_grado: [],
            por_jornada: [],
            justificaciones: { total_justificaciones: 0 },
            ausentes_sin_justificacion: []
          }
        });
      }

      // Obtener estadísticas de asistencia del día
      const asistenciaQuery = `
        SELECT 
          COUNT(DISTINCT a.estudiante_id) as estudiantes_asistieron,
          COUNT(DISTINCT e.id) as total_estudiantes,
          (COUNT(DISTINCT a.estudiante_id) / COUNT(DISTINCT e.id) * 100) as porcentaje_asistencia
        FROM estudiantes e
        LEFT JOIN asistencias a ON e.id = a.estudiante_id 
          AND a.fecha = ?
        WHERE e.id IS NOT NULL
      `;

      const [asistenciaStats] = await database.query(asistenciaQuery, [fechaConsulta]);

      // Obtener limite de cupos de la configuracion institucional (en lugar de system_config)
      const cuposQuery = `SELECT limite_cupos_restaurante FROM configuracion_institucional LIMIT 1`;
      const [cuposResult] = await database.query(cuposQuery);
      const limiteCupos = cuposResult && cuposResult.length > 0 ? cuposResult[0].limite_cupos_restaurante : 270;

      // Obtener asistencia por grado
      const asistenciaPorGradoQuery = `
        SELECT 
          e.grado,
          COUNT(DISTINCT e.id) as total_estudiantes,
          COUNT(DISTINCT a.estudiante_id) as estudiantes_asistieron,
          (COUNT(DISTINCT a.estudiante_id) / COUNT(DISTINCT e.id) * 100) as porcentaje
        FROM estudiantes e
        LEFT JOIN asistencias a ON e.id = a.estudiante_id 
          AND a.fecha = ?
        GROUP BY e.grado
        ORDER BY e.grado
      `;

      const [asistenciaPorGrado] = await database.query(asistenciaPorGradoQuery, [fechaConsulta]);

      // Obtener asistencia por jornada
      const asistenciaPorJornadaQuery = `
        SELECT 
          e.jornada,
          COUNT(DISTINCT e.id) as total_estudiantes,
          COUNT(DISTINCT a.estudiante_id) as estudiantes_asistieron,
          (COUNT(DISTINCT a.estudiante_id) / COUNT(DISTINCT e.id) * 100) as porcentaje
        FROM estudiantes e
        LEFT JOIN asistencias a ON e.id = a.estudiante_id 
          AND a.fecha = ?
        GROUP BY e.jornada
        ORDER BY e.jornada
      `;

      const [asistenciaPorJornada] = await database.query(asistenciaPorJornadaQuery, [fechaConsulta]);

      // Obtener justificaciones del día
      const justificacionesQuery = `
        SELECT COUNT(*) as total_justificaciones
        FROM justificaciones
        WHERE fecha_falta = ?
      `;

      const [justificacionesStats] = await database.query(justificacionesQuery, [fechaConsulta]);

      // Lista de estudiantes ausentes sin justificación (INNER JOIN usuarios para obtener u.matricula de forma nativa)
      const ausentesQuery = `
        SELECT 
          e.nombre,
          e.apellidos,
          u.matricula,
          e.grado,
          e.jornada
        FROM estudiantes e
        INNER JOIN usuarios u ON e.usuario_id = u.id
        LEFT JOIN asistencias a ON e.id = a.estudiante_id 
          AND a.fecha = ?
        LEFT JOIN justificaciones j ON e.id = j.estudiante_id 
          AND j.fecha_falta = ?
        WHERE a.estudiante_id IS NULL AND j.estudiante_id IS NULL
        ORDER BY e.grado, e.apellidos, e.nombre
      `;

      const [ausentes] = await database.query(ausentesQuery, [fechaConsulta, fechaConsulta]);

      res.json({
        status: 'SUCCESS',
        message: 'Reporte diario generado exitosamente',
        data: {
          fecha: fechaConsulta,
          resumen: {
            ...(asistenciaStats && asistenciaStats[0] ? asistenciaStats[0] : {}),
            limite_cupos_restaurante: limiteCupos
          },
          por_grado: asistenciaPorGrado,
          por_jornada: asistenciaPorJornada,
          justificaciones: justificacionesStats && justificacionesStats[0] ? justificacionesStats[0] : { total_justificaciones: 0 },
          ausentes_sin_justificacion: ausentes
        }
      });
    } catch (error) {
      console.error('Error al generar reporte diario:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        error: error.message
      });
    }
  },

  // Reporte mensual de asistencia
  getReporteMensual: async (req, res) => {
    try {
      const { mes, año } = req.query;
      const colombiaDateStr = getColombiaDate(); // YYYY-MM-DD
      const [colombiaYear, colombiaMonth] = colombiaDateStr.split('-');
      const mesConsulta = mes || parseInt(colombiaMonth, 10);
      const añoConsulta = año || parseInt(colombiaYear, 10);

      // Asistencia promedio del mes
      const promedioMensualQuery = `
        SELECT 
          AVG(dias_asistencia.estudiantes_dia) as promedio_asistencia_diaria,
          COUNT(DISTINCT a.fecha) as dias_con_clases,
          COUNT(DISTINCT e.id) as total_estudiantes
        FROM estudiantes e
        CROSS JOIN (
          SELECT fecha, COUNT(DISTINCT estudiante_id) as estudiantes_dia
          FROM asistencias
          WHERE MONTH(fecha) = ? AND YEAR(fecha) = ?
          GROUP BY fecha
        ) as dias_asistencia
        LEFT JOIN asistencias a ON e.id = a.estudiante_id 
          AND MONTH(a.fecha) = ? AND YEAR(a.fecha) = ?
      `;

      const [promedioMensual] = await database.query(promedioMensualQuery, [mesConsulta, añoConsulta, mesConsulta, añoConsulta]);

      // Asistencia diaria del mes
      const asistenciaDiariaQuery = `
        SELECT 
          a.fecha,
          COUNT(DISTINCT a.estudiante_id) as estudiantes_asistieron,
          (SELECT COUNT(*) FROM estudiantes) as total_estudiantes,
          (COUNT(DISTINCT a.estudiante_id) / (SELECT COUNT(*) FROM estudiantes) * 100) as porcentaje
        FROM asistencias a
        WHERE MONTH(a.fecha) = ? AND YEAR(a.fecha) = ?
        GROUP BY a.fecha
        ORDER BY a.fecha
      `;

      const [asistenciaDiaria] = await database.query(asistenciaDiariaQuery, [mesConsulta, añoConsulta]);

      // Top estudiantes con más faltas (INNER JOIN usuarios para u.matricula)
      const estudiantesConFaltasQuery = `
        SELECT 
          e.nombre,
          e.apellidos,
          u.matricula,
          e.grado,
          COUNT(dias_mes.fecha) as dias_totales,
          COUNT(DISTINCT a.fecha) as dias_asistidos,
          (COUNT(dias_mes.fecha) - COUNT(DISTINCT a.fecha)) as dias_faltados
        FROM estudiantes e
        INNER JOIN usuarios u ON e.usuario_id = u.id
        CROSS JOIN (
          SELECT DISTINCT fecha
          FROM asistencias
          WHERE MONTH(fecha) = ? AND YEAR(fecha) = ?
        ) as dias_mes
        LEFT JOIN asistencias a ON e.id = a.estudiante_id 
          AND a.fecha = dias_mes.fecha
        GROUP BY e.id, e.nombre, e.apellidos, u.matricula, e.grado
        HAVING dias_faltados > 0
        ORDER BY dias_faltados DESC
        LIMIT 10
      `;

      const [estudiantesConFaltas] = await database.query(estudiantesConFaltasQuery, [mesConsulta, añoConsulta]);

      // Justificaciones del mes
      const justificacionesMesQuery = `
        SELECT 
          estado,
          COUNT(*) as cantidad
        FROM justificaciones
        WHERE MONTH(fecha_falta) = ? AND YEAR(fecha_falta) = ?
        GROUP BY estado
      `;

      const [justificacionesMes] = await database.query(justificacionesMesQuery, [mesConsulta, añoConsulta]);

      res.json({
        status: 'SUCCESS',
        message: 'Reporte mensual generado exitosamente',
        data: {
          mes: mesConsulta,
          año: añoConsulta,
          resumen: promedioMensual && promedioMensual[0] ? promedioMensual[0] : {},
          asistencia_diaria: asistenciaDiaria,
          estudiantes_con_faltas: estudiantesConFaltas,
          justificaciones: justificacionesMes
        }
      });
    } catch (error) {
      console.error('Error al generar reporte mensual:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        error: error.message
      });
    }
  },

  // Estadísticas generales
  getEstadisticas: async (req, res) => {
    try {
      // Estadísticas generales
      const estadisticasGeneralesQuery = `
        SELECT 
          (SELECT COUNT(*) FROM estudiantes) as total_estudiantes,
          (SELECT COUNT(*) FROM usuarios WHERE rol = 'docente') as total_docentes,
          (SELECT COUNT(*) FROM justificaciones WHERE estado = 'pendiente') as justificaciones_pendientes,
          (SELECT COUNT(*) FROM asistencias WHERE fecha = CURDATE()) as asistencias_hoy
      `;

      const [estadisticasGenerales] = await database.query(estadisticasGeneralesQuery);

      // Distribución por grado
      const distribucionGradoQuery = `
        SELECT 
          grado,
          COUNT(*) as cantidad_estudiantes
        FROM estudiantes
        GROUP BY grado
        ORDER BY grado
      `;

      const [distribucionGrado] = await database.query(distribucionGradoQuery);

      // Distribución por jornada
      const distribucionJornadaQuery = `
        SELECT 
          jornada,
          COUNT(*) as cantidad_estudiantes
        FROM estudiantes
        GROUP BY jornada
        ORDER BY jornada
      `;

      const [distribucionJornada] = await database.query(distribucionJornadaQuery);

      // Asistencia de los últimos 7 días
      const asistenciaUltimosDiasQuery = `
        SELECT 
          a.fecha,
          COUNT(DISTINCT a.estudiante_id) as estudiantes_asistieron,
          (SELECT COUNT(*) FROM estudiantes) as total_estudiantes
        FROM asistencias a
        WHERE a.fecha >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
        GROUP BY a.fecha
        ORDER BY a.fecha
      `;

      const [asistenciaUltimosDias] = await database.query(asistenciaUltimosDiasQuery);

      // Justificaciones por estado (últimos 30 días)
      const justificacionesEstadoQuery = `
        SELECT 
          estado,
          COUNT(*) as cantidad
        FROM justificaciones
        WHERE fecha_solicitud >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
        GROUP BY estado
      `;

      const [justificacionesEstado] = await database.query(justificacionesEstadoQuery);

      res.json({
        status: 'SUCCESS',
        message: 'Estadísticas obtenidas exitosamente',
        data: {
          resumen: estadisticasGenerales && estadisticasGenerales[0] ? estadisticasGenerales[0] : {},
          distribucion_grado: distribucionGrado,
          distribucion_jornada: distribucionJornada,
          asistencia_ultimos_dias: asistenciaUltimosDias,
          justificaciones_estado: justificacionesEstado
        }
      });
    } catch (error) {
      console.error('Error al obtener estadísticas:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        error: error.message
      });
    }
  },

  // Obtener estadísticas generales para el historial completo
  async getEstadisticasGenerales(req, res) {
    try {
      console.log('🔍 Iniciando cálculo de estadísticas generales...');
      
      // Total de estudiantes (todos los estudiantes registrados)
      console.log('📊 Consultando total de estudiantes...');
      const totalEstudiantesResult = await database.query(
        'SELECT COUNT(*) as total FROM estudiantes'
      );
      console.log('✅ Total estudiantes:', totalEstudiantesResult[0]);

      // Total de suplentes activos
      console.log('📊 Consultando total de suplentes...');
      const totalSuplentesResult = await database.query(
        'SELECT COUNT(*) as total FROM suplentes WHERE activo = 1'
      );
      console.log('✅ Total suplentes:', totalSuplentesResult[0]);

      // Total de asistencias de estudiantes (este mes)
      console.log('📊 Consultando asistencias de estudiantes...');
      const asistenciasEstudiantesResult = await database.query(`
        SELECT COUNT(*) as total 
        FROM asistencias 
        WHERE MONTH(fecha) = MONTH(CURRENT_DATE()) 
        AND YEAR(fecha) = YEAR(CURRENT_DATE())
      `);
      console.log('✅ Asistencias estudiantes:', asistenciasEstudiantesResult[0]);

      // Total de asistencias de suplentes (este mes)
      console.log('📊 Consultando asistencias de suplentes...');
      const asistenciasSuplenteResult = await database.query(`
        SELECT COUNT(*) as total 
        FROM asistencias_suplentes 
        WHERE MONTH(fecha) = MONTH(CURRENT_DATE()) 
        AND YEAR(fecha) = YEAR(CURRENT_DATE())
      `);
      console.log('✅ Asistencias suplentes:', asistenciasSuplenteResult[0]);

      // Total de justificaciones (este mes)
      console.log('📊 Consultando justificaciones...');
      const justificacionesResult = await database.query(`
        SELECT COUNT(*) as total 
        FROM justificaciones 
        WHERE MONTH(fecha_solicitud) = MONTH(CURRENT_DATE()) 
        AND YEAR(fecha_solicitud) = YEAR(CURRENT_DATE())
      `);
      console.log('✅ Justificaciones:', justificacionesResult[0]);

      const estadisticas = {
        totalEstudiantes: totalEstudiantesResult[0].total,
        totalSuplentes: totalSuplentesResult[0].total,
        totalAsistenciasEstudiantes: asistenciasEstudiantesResult[0].total,
        totalAsistenciasSuplentes: asistenciasSuplenteResult[0].total,
        totalJustificaciones: justificacionesResult[0].total
      };

      console.log('✅ Estadísticas generales calculadas:', estadisticas);

      res.json({
        status: 'SUCCESS',
        data: estadisticas
      });
    } catch (error) {
      console.error('Error al obtener estadísticas generales:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        error: error.message
      });
    }
  },

  // Tendencias para gráficos
  async getTendencias(req, res) {
    console.log('🔍 getTendencias called');
    
    try {
      console.log('🔍 Iniciando getTendencias...');
      
      // Respuesta simple de prueba
      res.json({
        status: 'SUCCESS',
        message: 'Endpoint de tendencias funcionando',
        data: [
          { dia: 1, total_asistencias: 5 },
          { dia: 2, total_asistencias: 8 },
          { dia: 3, total_asistencias: 12 }
        ]
      });
      
    } catch (error) {
      console.error('❌ Error en getTendencias:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        error: error.message
      });
    }
  }
};

module.exports = reportesController;
