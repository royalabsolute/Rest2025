const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Justification = require('../models/Justification');
const database = require('../config/database');
const emailService = require('../utils/emailService');
const { getColombiaDate, getColombiaDateTime } = require('../utils/dateHelper');

class StudentController {
  // Obtener perfil completo del estudiante actual
  static async getMyProfile(req, res) {
    try {
      console.log('🔍 [getMyProfile] Usuario autenticado:', req.user);
      console.log('🔍 [getMyProfile] ID de usuario:', req.user.id);
      
      const student = await Student.findByUserId(req.user.id);
      console.log('🔍 [getMyProfile] Estudiante encontrado:', student);
      
      if (!student) {
        console.log('❌ [getMyProfile] No se encontró estudiante para usuario:', req.user.id);
        return res.status(404).json({
          status: 'ERROR',
          message: 'Perfil de estudiante no encontrado'
        });
      }

      console.log('✅ [getMyProfile] Enviando perfil del estudiante:', student);
      res.json({
        status: 'SUCCESS',
        data: student
      });
    } catch (error) {
      console.error('🚨 [getMyProfile] Error obteniendo perfil de estudiante:', error);
      console.error('🚨 [getMyProfile] Error stack:', error.stack);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Actualizar perfil del estudiante actual
  static async updateMyProfile(req, res) {
    try {
      const student = await Student.findByUserId(req.user.id);
      
      if (!student) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Perfil de estudiante no encontrado'
        });
      }

      const { 
        nombre, 
        apellidos, 
        telefono, 
        grado, 
        jornada, 
        estrato, 
        fecha_nacimiento,
        email
      } = req.body;

      console.log('[updateMyProfile] Datos recibidos:', {
        nombre, apellidos, telefono, grado, jornada, estrato, fecha_nacimiento
      });

      // Validar jornada
      if (jornada && !['Mañana', 'Tarde'].includes(jornada)) {
        return res.status(400).json({
          status: 'ERROR',
          message: `Jornada inválida: "${jornada}". Debe ser "Mañana" o "Tarde"`
        });
      }

      // Validar estrato
      if (estrato !== null && estrato !== undefined && (estrato < 1 || estrato > 6)) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'El estrato debe estar entre 1 y 6'
        });
      }
      
      // Actualizar estudiante
      await Student.update(student.id, {
        nombre,
        apellidos,
        telefono,
        grado,
        jornada,
        estrato,
        fecha_nacimiento
      });

      // Si se proporcionó email, actualizar también en la tabla usuarios
      if (email && email !== student.email) {
        await database.query(
          'UPDATE usuarios SET email = ? WHERE id = ?',
          [email, req.user.id]
        );
      }

      // Obtener el perfil actualizado completo
      const refreshedStudent = await Student.findByUserId(req.user.id);

      res.json({
        status: 'SUCCESS',
        message: 'Perfil actualizado exitosamente',
        data: refreshedStudent
      });
    } catch (error) {
      console.error('❌ [updateMyProfile] Error completo:', error);
      console.error('❌ [updateMyProfile] Error message:', error.message);
      console.error('❌ [updateMyProfile] Error code:', error.code);
      console.error('❌ [updateMyProfile] Error sqlMessage:', error.sqlMessage);
      
      let errorMessage = 'Error interno del servidor';
      
      // Si es un error de MySQL
      if (error.code === 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD' || error.sqlMessage) {
        errorMessage = `Error de validación: ${error.sqlMessage || error.message}`;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      res.status(500).json({
        status: 'ERROR',
        message: errorMessage
      });
    }
  }

  // Obtener asistencias del estudiante actual
  static async getMyAttendance(req, res) {
    try {
      const student = await Student.findByUserId(req.user.id);
      
      if (!student) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Perfil de estudiante no encontrado'
        });
      }

      const { year, month } = req.query;
      
      // Obtener asistencias
      let attendance;
      if (year && month) {
        attendance = await Attendance.getMonthlyReportByStudent(student.id, year, month);
      } else {
        attendance = await Attendance.findByStudentId(student.id, 365); // Último año completo
      }

      // ✅ FILTRAR SÁBADOS Y DOMINGOS de las asistencias
      attendance = attendance.filter(a => {
        const date = new Date(a.fecha);
        const dayOfWeek = date.getDay();
        return dayOfWeek !== 0 && dayOfWeek !== 6; // Excluir domingo (0) y sábado (6)
      });

      // Obtener justificaciones aprobadas del estudiante
      const justifications = await Justification.findByStudentId(student.id);
      const approvedJustifications = justifications.filter(j => j.estado === 'aprobada');

      // ✅ FILTRAR SÁBADOS Y DOMINGOS de las justificaciones
      const filteredJustifications = approvedJustifications.filter(j => {
        const date = new Date(j.fecha_falta);
        const dayOfWeek = date.getDay();
        return dayOfWeek !== 0 && dayOfWeek !== 6; // Excluir domingo (0) y sábado (6)
      });

      // Crear un mapa de fechas con justificaciones aprobadas
      const justificationMap = {};
      filteredJustifications.forEach(j => {
        justificationMap[j.fecha_falta] = j;
      });

      // Crear un mapa de fechas con asistencias
      const attendanceMap = {};
      attendance.forEach(a => {
        attendanceMap[a.fecha] = a;
      });

      // Combinar ambos conjuntos de datos
      const combinedData = [];

      // Agregar todas las asistencias (marcadas como presente)
      attendance.forEach(a => {
        combinedData.push({
          fecha: a.fecha,
          presente: true,
          justificada: false,
          hora_registro: a.hora_entrada,
          metodo_registro: a.metodo_registro,
          observaciones: a.observaciones,
          tipo: 'asistencia'
        });
      });

      // Agregar todas las justificaciones aprobadas (marcadas como justificada)
      filteredJustifications.forEach(j => {
        // Solo agregar si NO hay asistencia para esa fecha
        if (!attendanceMap[j.fecha_falta]) {
          combinedData.push({
            fecha: j.fecha_falta,
            presente: false,
            justificada: true,
            hora_registro: null,
            metodo_registro: null,
            observaciones: j.motivo,
            tipo: 'justificacion',
            justificacion_id: j.id,
            estado_justificacion: j.estado,
            fecha_revision: j.fecha_revision
          });
        }
      });

      // Ordenar por fecha descendente
      combinedData.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

      res.json({
        status: 'SUCCESS',
        data: combinedData
      });
    } catch (error) {
      console.error('Error obteniendo asistencias:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Obtener justificaciones del estudiante actual
  static async getMyJustifications(req, res) {
    try {
      const student = await Student.findByUserId(req.user.id);
      
      if (!student) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Perfil de estudiante no encontrado'
        });
      }

      const justifications = await Justification.findByStudentId(student.id);

      res.json({
        status: 'SUCCESS',
        data: justifications
      });
    } catch (error) {
      console.error('Error obteniendo justificaciones:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Crear justificación de falta
  static async createJustification(req, res) {
    try {
      const student = await Student.findByUserId(req.user.id);
      
      if (!student) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Perfil de estudiante no encontrado'
        });
      }

      const { fecha_falta, motivo } = req.body;
      const archivo_adjunto = req.file ? req.file.path : null;

      const justification = await Justification.create({
        estudiante_id: student.id,
        fecha_falta,
        motivo,
        archivo_adjunto
      });

      res.status(201).json({
        status: 'SUCCESS',
        message: 'Justificación enviada exitosamente',
        data: justification
      });
    } catch (error) {
      console.error('Error creando justificación:', error);
      res.status(500).json({
        status: 'ERROR',
        message: error.message || 'Error interno del servidor'
      });
    }
  }

  // ========== RUTAS PARA DOCENTES/ALFABETIZADORES ==========

  // Obtener todos los estudiantes validados (para docentes)
  static async getAllStudents(req, res) {
    try {
      const students = await Student.findAllValidated();

      res.json({
        status: 'SUCCESS',
        data: students
      });
    } catch (error) {
      console.error('Error obteniendo estudiantes:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Buscar estudiantes por nombre o matrícula (para registro manual)
  static async searchStudents(req, res) {
    try {
      const { q } = req.query;
      
      if (!q || q.length < 2) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'El término de búsqueda debe tener al menos 2 caracteres'
        });
      }

      const students = await Student.searchByName(q);

      res.json({
        status: 'SUCCESS',
        data: students
      });
    } catch (error) {
      console.error('Error buscando estudiantes:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Registrar asistencia (para docentes/alfabetizadores)
  static async registerAttendance(req, res) {
    try {
      const { estudiante_id, metodo_registro, observaciones } = req.body;
      const fecha = getColombiaDate();
      const hora_entrada = getColombiaDateTime().split(' ')[1];

      // Verificar que el estudiante existe
      const student = await Student.findById(estudiante_id);
      if (!student) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Estudiante no encontrado'
        });
      }

      // Registrar asistencia
      const attendance = await Attendance.create({
        estudiante_id,
        fecha,
        hora_entrada,
        metodo_registro,
        registrado_por: req.user.id,
        observaciones: observaciones || null // Convertir undefined a null
      });

      // Resetear faltas consecutivas
      await Student.resetConsecutiveAbsences(estudiante_id);

      res.status(201).json({
        status: 'SUCCESS',
        message: 'Asistencia registrada exitosamente',
        data: {
          ...attendance,
          estudiante: {
            nombre: student.nombre,
            apellidos: student.apellidos,
            grado: student.grado,
            foto_perfil: student.foto_perfil
          }
        }
      });
    } catch (error) {
      console.error('Error registrando asistencia:', error);
      res.status(500).json({
        status: 'ERROR',
        message: error.message || 'Error interno del servidor'
      });
    }
  }

  // ✅ NUEVO: Rechazar asistencia (para docentes/alfabetizadores)
  static async rejectAttendance(req, res) {
    try {
      const { estudiante_id, motivo_rechazo } = req.body;
      const fecha = getColombiaDate();
      const hora_entrada = getColombiaDateTime().split(' ')[1];

      console.log('🚫 Procesando rechazo de asistencia:', { estudiante_id, motivo_rechazo, fecha });

      // Verificar que el estudiante existe
      const student = await Student.findById(estudiante_id);
      if (!student) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Estudiante no encontrado'
        });
      }

      // Verificar si ya existe un registro (aceptado o rechazado) para hoy
      const existingAttendance = await database.query(
        `SELECT * FROM asistencias 
         WHERE estudiante_id = ? AND fecha = ?`,
        [estudiante_id, fecha]
      );

      if (existingAttendance && existingAttendance.length > 0) {
        const registro = existingAttendance[0];
        if (registro.rechazado === 1) {
          return res.status(400).json({
            status: 'ERROR',
            message: 'El estudiante ya tiene un intento rechazado el día de hoy. No puede volver a intentar.'
          });
        } else {
          return res.status(400).json({
            status: 'ERROR',
            message: 'El estudiante ya tiene asistencia registrada el día de hoy'
          });
        }
      }

      // Registrar asistencia rechazada
      const result = await database.query(
        `INSERT INTO asistencias 
         (estudiante_id, fecha, hora_entrada, metodo_registro, registrado_por, validado, rechazado, motivo_rechazo)
         VALUES (?, ?, ?, 'manual', ?, 0, 1, ?)`,
        [estudiante_id, fecha, hora_entrada, req.user.id, motivo_rechazo || 'Entrada rechazada']
      );

      console.log('✅ Asistencia rechazada registrada con ID:', result.insertId);

      // Obtener información del acudiente para enviar email
      try {
        const acudientes = await database.query(
          'SELECT * FROM acudientes WHERE estudiante_id = ? LIMIT 1',
          [estudiante_id]
        );
        const acudiente = acudientes && acudientes.length > 0 ? acudientes[0] : null;

        // Obtener email del estudiante desde usuarios
        const usuarios = await database.query(
          'SELECT email, matricula FROM usuarios WHERE id = ?',
          [student.usuario_id]
        );
        
        if (usuarios && usuarios.length > 0) {
          student.email = usuarios[0].email;
          student.matricula = usuarios[0].matricula;
        }

        // Enviar email de notificación
        console.log('📧 Enviando email de asistencia rechazada...');
        await emailService.sendAsistenciaRechazadaEmail(
          student,
          acudiente,
          fecha,
          hora_entrada,
          motivo_rechazo || 'Entrada rechazada'
        );
        console.log('✅ Email de asistencia rechazada enviado');
      } catch (emailError) {
        console.error('⚠️ Error enviando email (no afecta la operación):', emailError);
        // No fallar la operación si el email falla
      }

      res.status(201).json({
        status: 'SUCCESS',
        message: 'Entrada rechazada y registrada. El estudiante no podrá volver a intentar hoy.',
        data: {
          asistencia_id: result.insertId,
          estudiante: {
            nombre: student.nombre,
            apellidos: student.apellidos,
            grado: student.grado
          },
          fecha,
          hora_entrada,
          motivo_rechazo,
          bloqueado_hasta: fecha
        }
      });
    } catch (error) {
      console.error('❌ Error rechazando asistencia:', error);
      res.status(500).json({
        status: 'ERROR',
        message: error.message || 'Error interno del servidor'
      });
    }
  }

  // Buscar estudiante por código de barras (incluye estudiantes de prueba)
  static async findByBarcode(req, res) {
    try {
      const { barcode } = req.params;

      console.log('🔍 Buscando estudiante por código:', barcode);

      // Primero buscar en estudiantes regulares
      let student = await Student.findByBarcode(barcode);
      
      if (student) {
        console.log('✅ Estudiante regular encontrado:', student.nombre);
        return res.json({
          status: 'SUCCESS',
          data: student
        });
      }

      // Si no se encontró, buscar en estudiantes de prueba
      console.log('🔍 Buscando en estudiantes de prueba...');
      
      const testStudents = await database.query(`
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
        WHERE e.nombre LIKE 'Prueba %' AND e.codigo_qr = ?
        LIMIT 1
      `, [barcode]);

      if (testStudents.length > 0) {
        const testStudent = testStudents[0];
        console.log('✅ Estudiante de prueba encontrado:', testStudent.nombre);
        
        return res.json({
          status: 'SUCCESS',
          data: {
            ...testStudent,
            es_estudiante_prueba: true // Marcar como estudiante de prueba
          }
        });
      }
      
      // No encontrado en ninguna parte
      console.log('❌ Estudiante no encontrado para código:', barcode);
      return res.status(404).json({
        status: 'ERROR',
        message: 'Estudiante no encontrado o no validado'
      });
    } catch (error) {
      console.error('Error buscando por código de barras:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Obtener asistencias del día actual
  static async getTodayAttendance(req, res) {
    try {
      const today = getColombiaDate();
      const attendance = await Attendance.findByDate(today);

      res.json({
        status: 'SUCCESS',
        data: attendance
      });
    } catch (error) {
      console.error('Error obteniendo asistencias del día:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Obtener estadísticas del día actual
  static async getTodayStats(req, res) {
    try {
      const today = getColombiaDate();
      
      const stats = await Attendance.getDailyStats(today);
      const totalStudents = await Student.findAllValidated();
      const absentStudents = await Attendance.findAbsentStudents(today);

      res.json({
        status: 'SUCCESS',
        data: {
          fecha: today,
          total_estudiantes: totalStudents.length,
          total_asistencias: stats.total_asistencias || 0,
          estudiantes_ausentes: absentStudents.length,
          por_escaner: stats.por_escaner || 0,
          por_camara: stats.por_camara || 0,
          por_manual: stats.por_manual || 0
        }
      });
    } catch (error) {
      console.error('Error obteniendo estadísticas del día:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Obtener lista de estudiantes suplentes
  static async getSuplentes(req, res) {
    try {
      const database = require('../config/database');
      
      // Obtener suplentes con información de asistencia de hoy
      const query = `
        SELECT 
          s.*, 
          u.email as registrado_por_email, 
          u.matricula as registrado_por_matricula,
          CASE 
            WHEN a.id IS NOT NULL THEN 1 
            ELSE 0 
          END as asistencia_registrada_hoy
        FROM suplentes s
        LEFT JOIN usuarios u ON s.registrado_por = u.id
        LEFT JOIN asistencias_suplentes a ON s.id = a.suplente_id 
          AND DATE(a.fecha) = CURDATE()
        WHERE s.activo = 1
        ORDER BY s.fecha_registro DESC
      `;
      
      const suplentes = await database.query(query);
      
      res.json({
        status: 'SUCCESS',
        data: suplentes || []
      });
    } catch (error) {
      console.error('❌ Error obteniendo suplentes:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor: ' + error.message
      });
    }
  }

  // Obtener historial de asistencias de suplentes
  static async getSuplenteAttendances(req, res) {
    try {
      const database = require('../config/database');
      
      const query = `
        SELECT 
          as_sup.id,
          as_sup.fecha,
          as_sup.hora_entrada,
          as_sup.observaciones,
          s.nombres,
          s.apellidos,
          s.grado,
          s.jornada,
          u.email as registrado_por_email
        FROM asistencias_suplentes as_sup
        INNER JOIN suplentes s ON as_sup.suplente_id = s.id
        LEFT JOIN usuarios u ON as_sup.registrado_por = u.id
        ORDER BY as_sup.fecha DESC, as_sup.hora_entrada DESC
        LIMIT 100
      `;
      
      const asistencias = await database.query(query);
      
      res.json({
        status: 'SUCCESS',
        data: asistencias || []
      });
    } catch (error) {
      console.error('❌ Error obteniendo asistencias de suplentes:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor: ' + error.message
      });
    }
  }

  // Registrar estudiante suplente
  static async registerSuplente(req, res) {
    try {
      const database = require('../config/database');
      const { nombres, apellidos, grado, jornada } = req.body;
      
      if (!nombres || !apellidos || !grado || !jornada) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'Nombres, apellidos, grado y jornada son requeridos'
        });
      }

      // Verificar si el suplente ya existe
      const existeQuery = `
        SELECT id FROM suplentes 
        WHERE nombres = ? AND apellidos = ? AND grado = ? AND jornada = ? AND activo = 1
      `;
      const existe = await database.query(existeQuery, [nombres, apellidos, grado, jornada]);
      
      if (existe.length > 0) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'Este estudiante suplente ya está registrado'
        });
      }
      
      const query = `
        INSERT INTO suplentes 
        (nombres, apellidos, grado, jornada, registrado_por, fecha_registro, activo)
        VALUES (?, ?, ?, ?, ?, NOW(), 1)
      `;
      
      const result = await database.query(query, [
        nombres, apellidos, grado, jornada, req.user.id
      ]);
      
      res.json({
        status: 'SUCCESS',
        message: 'Estudiante suplente registrado exitosamente',
        data: { id: result.insertId }
      });
    } catch (error) {
      console.error('❌ Error registrando suplente:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor: ' + error.message
      });
    }
  }

  // Registrar asistencia de suplente
  static async registerSuplenteAttendance(req, res) {
    try {
      const database = require('../config/database');
      const { suplente_id, observaciones } = req.body;
      
      console.log('Registrando asistencia para suplente:', { suplente_id, observaciones }); // Debug
      
      if (!suplente_id) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'ID del suplente es requerido'
        });
      }

      // Verificar que el suplente existe y está activo
      const suplenteQuery = `
        SELECT id, nombres, apellidos, total_asistencias 
        FROM suplentes 
        WHERE id = ? AND activo = 1
      `;
      const suplente = await database.query(suplenteQuery, [suplente_id]);
      
      if (suplente.length === 0) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Suplente no encontrado o inactivo'
        });
      }

      // Verificar si ya tiene asistencia hoy
      const today = getColombiaDate();
      const existeHoyQuery = `
        SELECT id FROM asistencias_suplentes 
        WHERE suplente_id = ? AND fecha = ?
      `;
      const existeHoy = await database.query(existeHoyQuery, [suplente_id, today]);
      
      if (existeHoy.length > 0) {
        return res.status(400).json({
          status: 'ERROR',
          message: `${suplente[0].nombres} ${suplente[0].apellidos} ya tiene asistencia registrada hoy`
        });
      }

      // Registrar la asistencia
      const hora = getColombiaDateTime().split(' ')[1];
      
      const insertQuery = `
        INSERT INTO asistencias_suplentes 
        (suplente_id, fecha, hora_entrada, registrado_por, observaciones)
        VALUES (?, ?, ?, ?, ?)
      `;
      
      const result = await database.query(insertQuery, [
        suplente_id, today, hora, req.user.id, observaciones || null
      ]);

      // Actualizar contador de asistencias en la tabla suplentes
      const updateQuery = `
        UPDATE suplentes 
        SET total_asistencias = total_asistencias + 1 
        WHERE id = ?
      `;
      await database.query(updateQuery, [suplente_id]);
      
      res.json({
        status: 'SUCCESS',
        message: 'Asistencia de suplente registrada exitosamente',
        data: { 
          id: result.insertId,
          suplente: suplente[0],
          fecha: today,
          hora: hora
        }
      });
    } catch (error) {
      console.error('❌ Error registrando asistencia de suplente:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor: ' + error.message
      });
    }
  }

  // Obtener historial completo de asistencias con estadísticas por estudiante
  static async getHistorialCompleto(req, res) {
    try {
      const database = require('../config/database');
      const usuarioId = req.user?.id;
      const usuarioRol = req.user?.rol;
      
      console.log(`📊 [HISTORIAL] Usuario: ${usuarioId}, Rol: ${usuarioRol}`);
      
      // Si es alfabetizador/docente, solo mostrar estudiantes que haya atendido
      const esAlfabetizador = usuarioRol === 'alfabetizador' || usuarioRol === 'docente';
      
      let query;
      let params = [];
      
      if (esAlfabetizador) {
        // Filtrar solo estudiantes atendidos por este alfabetizador
        query = `
          SELECT DISTINCT
            e.id,
            e.nombre,
            e.apellidos,
            e.grado,
            e.jornada,
            u.matricula,
            u.email,
            e.foto_perfil,
            (SELECT COUNT(DISTINCT a2.id) FROM asistencias a2 
             WHERE a2.estudiante_id = e.id AND a2.registrado_por = ?) as total_asistencias,
            (SELECT COUNT(DISTINCT j2.id) FROM justificaciones j2 
             WHERE j2.estudiante_id = e.id AND j2.estado = 'aprobada') as total_justificaciones,
            0 as total_faltas
          FROM estudiantes e
          INNER JOIN usuarios u ON e.usuario_id = u.id
          WHERE u.estado = 'validado'
          AND EXISTS (
            SELECT 1 FROM asistencias a 
            WHERE a.estudiante_id = e.id 
            AND a.registrado_por = ?
          )
          ORDER BY e.apellidos, e.nombre
        `;
        params = [usuarioId, usuarioId];
        console.log(`📚 [HISTORIAL] Filtrando estudiantes atendidos por alfabetizador ID: ${usuarioId}`);
      } else {
        // Admin/Secretaria ven todos los estudiantes
        query = `
          SELECT 
            e.id,
            e.nombre,
            e.apellidos,
            e.grado,
            e.jornada,
            u.matricula,
            u.email,
            e.foto_perfil,
            (SELECT COUNT(DISTINCT a2.id) FROM asistencias a2 
             WHERE a2.estudiante_id = e.id AND a2.validado = 1) as total_asistencias,
            (SELECT COUNT(DISTINCT j2.id) FROM justificaciones j2 
             WHERE j2.estudiante_id = e.id AND j2.estado = 'aprobada') as total_justificaciones,
            0 as total_faltas
          FROM estudiantes e
          INNER JOIN usuarios u ON e.usuario_id = u.id
          WHERE u.estado = 'validado'
          ORDER BY e.apellidos, e.nombre
        `;
        console.log(`👑 [HISTORIAL] Mostrando todos los estudiantes (Admin/Secretaria)`);
      }
      
      const estudiantes = await database.query(query, params);
      
      console.log(`✅ [HISTORIAL] Estudiantes encontrados: ${estudiantes.length}`);
      
      res.json({
        status: 'SUCCESS',
        data: estudiantes || []
      });
    } catch (error) {
      console.error('❌ [HISTORIAL] Error obteniendo historial completo:', error);
      console.error('❌ [HISTORIAL] Stack:', error.stack);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Buscar estudiante por código QR o matrícula
  static async findStudentByCode(req, res) {
    try {
      const { codigo } = req.params;
      console.log('🔍 Buscando estudiante con código:', codigo);
      
      if (!codigo || codigo.trim() === '') {
        return res.status(400).json({
          status: 'ERROR',
          message: 'Código es requerido'
        });
      }
      
      const query = `
        SELECT 
          e.id,
          e.nombre,
          e.apellidos,
          e.grado,
          e.jornada,
          e.foto_perfil,
          u.matricula,
          e.codigo_qr,
          u.estado,
          (SELECT COUNT(*) FROM asistencias a 
           WHERE a.estudiante_id = e.id 
           AND a.fecha = CURDATE()) as asistencia_hoy
        FROM estudiantes e
        INNER JOIN usuarios u ON e.usuario_id = u.id
        WHERE (e.codigo_qr = ? OR u.matricula = ?) 
        AND u.estado = 'validado'
        LIMIT 1
      `;
      
      console.log('📋 Ejecutando query con código:', codigo);
      const estudiantes = await database.query(query, [codigo, codigo]);
      console.log('📊 Resultados encontrados:', estudiantes.length);
      
      if (!estudiantes || estudiantes.length === 0) {
        console.log('❌ No se encontró estudiante con código:', codigo);
        return res.status(404).json({
          status: 'ERROR',
          message: 'Código QR no válido o estudiante no encontrado'
        });
      }
      
      console.log('✅ Estudiante encontrado:', estudiantes[0].nombre, estudiantes[0].apellidos);
      
      const estudiante = estudiantes[0];
      const yaRegistroAsistencia = estudiante.asistencia_hoy > 0;
      
      // Si ya registró asistencia, enviar status especial
      if (yaRegistroAsistencia) {
        console.log('⚠️ Estudiante ya registró asistencia hoy:', estudiante.nombre);
        return res.json({
          status: 'ALREADY_REGISTERED',
          message: 'El estudiante ya registró asistencia hoy',
          data: {
            ...estudiante,
            ya_registro_asistencia: true
          }
        });
      }
      
      res.json({
        status: 'SUCCESS',
        data: {
          ...estudiante,
          ya_registro_asistencia: false
        }
      });
    } catch (error) {
      console.error('💥 Error buscando estudiante por código:', error);
      console.error('💥 Stack trace:', error.stack);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        details: error.message
      });
    }
  }

  // Editar estudiante suplente
  static async updateSuplente(req, res) {
    try {
      const database = require('../config/database');
      const { id } = req.params;
      const { nombres, apellidos, grado, jornada } = req.body;
      
      if (!id) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'ID del suplente es requerido'
        });
      }

      if (!nombres || !apellidos || !grado || !jornada) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'Todos los campos son requeridos (nombres, apellidos, grado, jornada)'
        });
      }
      
      // Verificar que el suplente existe
      const checkQuery = 'SELECT id FROM suplentes WHERE id = ? AND activo = 1';
      const existing = await database.query(checkQuery, [id]);
      
      if (!existing || existing.length === 0) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Suplente no encontrado'
        });
      }
      
      const updateQuery = `
        UPDATE suplentes 
        SET nombres = ?, apellidos = ?, grado = ?, jornada = ?
        WHERE id = ? AND activo = 1
      `;
      
      await database.query(updateQuery, [nombres, apellidos, grado, jornada, id]);
      
      res.json({
        status: 'SUCCESS',
        message: 'Suplente actualizado exitosamente',
        data: {
          id: parseInt(id),
          nombres,
          apellidos,
          grado,
          jornada
        }
      });
    } catch (error) {
      console.error('Error actualizando suplente:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor: ' + error.message
      });
    }
  }

  // Eliminar estudiante suplente
  static async deleteSuplente(req, res) {
    try {
      const database = require('../config/database');
      const { id } = req.params;
      
      if (!id) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'ID del suplente es requerido'
        });
      }
      
      // Verificar que el suplente existe
      const checkQuery = 'SELECT id FROM suplentes WHERE id = ? AND activo = 1';
      const existing = await database.query(checkQuery, [id]);
      
      if (!existing || existing.length === 0) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Suplente no encontrado'
        });
      }
      
      // Eliminar primero las asistencias relacionadas (si las hay)
      await database.query('DELETE FROM asistencias_suplentes WHERE suplente_id = ?', [id]);
      
      // Luego eliminar el suplente físicamente
      const deleteQuery = 'DELETE FROM suplentes WHERE id = ?';
      await database.query(deleteQuery, [id]);
      
      res.json({
        status: 'SUCCESS',
        message: 'Suplente eliminado exitosamente'
      });
    } catch (error) {
      console.error('Error eliminando suplente:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor: ' + error.message
      });
    }
  }

  // Obtener suplentes con estadísticas de asistencia
  static async getSuplentesConEstadisticas(req, res) {
    try {
      console.log('🔍 Iniciando getSuplentesConEstadisticas...');
      const database = require('../config/database');
      
      // Consulta con las columnas reales de la tabla
      const query = `
        SELECT 
          s.id,
          s.nombres,
          s.apellidos,
          s.grado,
          s.jornada,
          s.total_asistencias,
          s.fecha_registro,
          COUNT(DISTINCT a.id) as asistencias_mes_actual,
          CASE WHEN s.activo = 1 THEN true ELSE false END as activo
        FROM suplentes s
        LEFT JOIN asistencias_suplentes a ON s.id = a.suplente_id 
          AND MONTH(a.fecha) = MONTH(CURRENT_DATE()) 
          AND YEAR(a.fecha) = YEAR(CURRENT_DATE())
        WHERE s.activo = 1
        GROUP BY s.id, s.nombres, s.apellidos, s.grado, s.jornada, s.total_asistencias, s.fecha_registro, s.activo
        ORDER BY s.nombres, s.apellidos
      `;
      
      console.log('📊 Ejecutando consulta de suplentes con estadísticas...');
      const suplentes = await database.query(query);
      console.log('✅ Consulta exitosa, suplentes encontrados:', suplentes.length);
      
      res.json({
        status: 'SUCCESS',
        message: 'Suplentes con estadísticas obtenidos exitosamente',
        data: suplentes
      });
    } catch (error) {
      console.error('Error al obtener suplentes con estadísticas:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        error: error.message
      });
    }
  }

  // Obtener todos los suplentes activos para el historial completo
  static async getAllSuplentesParaHistorial(req, res) {
    try {
      const database = require('../config/database');
      const suplentes = await database.query(`
        SELECT 
          s.id,
          s.nombres,
          s.apellidos,
          s.grado,
          s.jornada,
          s.total_asistencias,
          s.fecha_registro
        FROM suplentes s
        WHERE s.activo = 1
        ORDER BY s.nombres, s.apellidos
      `);

      res.json({
        status: 'SUCCESS',
        data: suplentes
      });
    } catch (error) {
      console.error('Error al obtener suplentes para historial:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        error: error.message
      });
    }
  }

  // Generar nuevo código QR para el estudiante
  static async generateMyQR(req, res) {
    try {
      const student = await Student.findByUserId(req.user.id);
      
      if (!student) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Perfil de estudiante no encontrado'
        });
      }

      // Generar un código QR único basado en la matrícula y timestamp
      const timestamp = Date.now();
      const qrCode = `${student.matricula || student.id}-${timestamp}`;
      
      console.log(`🔄 Generando nuevo QR para estudiante: ${student.nombre} ${student.apellidos}`);
      console.log(`🔄 Nuevo código QR: ${qrCode}`);

      // Actualizar código QR en la base de datos
      await database.query(
        'UPDATE estudiantes SET codigo_qr = ? WHERE id = ?',
        [qrCode, student.id]
      );

      res.json({
        status: 'SUCCESS',
        message: 'Código QR generado exitosamente',
        data: {
          qrCode: qrCode,
          estudiante: {
            nombre: student.nombre,
            apellidos: student.apellidos,
            matricula: student.matricula,
            grado: student.grado
          }
        }
      });
    } catch (error) {
      console.error('❌ Error generando código QR:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error al generar código QR'
      });
    }
  }

  // Subir foto de perfil del estudiante
  static async uploadProfilePhoto(req, res) {
    try {
      const userId = req.user.id;
      
      if (!req.file) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'No se proporcionó ninguna imagen'
        });
      }

      const filename = req.file.filename;
      console.log(`[uploadProfilePhoto] Subiendo foto de perfil: ${filename} para usuario: ${userId}`);
      
      // Obtener el estudiante
      const student = await Student.findByUserId(userId);
      
      if (!student) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Perfil de estudiante no encontrado'
        });
      }

      // Actualizar foto en la base de datos
      await database.query(
        'UPDATE estudiantes SET foto_perfil = ? WHERE usuario_id = ?',
        [filename, userId]
      );

      console.log(`[uploadProfilePhoto] Foto de perfil actualizada correctamente: ${filename}`);

      res.json({
        status: 'SUCCESS',
        message: 'Foto de perfil actualizada correctamente',
        data: { 
          filename,
          url: `/uploads/profiles/${filename}`
        }
      });
    } catch (error) {
      console.error('[uploadProfilePhoto] Error uploading profile photo:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error al subir la foto de perfil'
      });
    }
  }
}

module.exports = StudentController;
