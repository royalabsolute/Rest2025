const User = require('../models/User');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Justification = require('../models/Justification');
const database = require('../config/database');
const { mapToDatabase } = require('../utils/jornadaMapper');

class AdminController {
  // ========== DASHBOARD STATS ==========

  // Obtener estadísticas para el dashboard de admin (Optimizada con una sola consulta agregada)
  static async getDashboardStats(req, res) {
    try {
      console.log('📊 [ADMIN] Calculando estadísticas consolidadas del dashboard...');
      
      const statsQuery = `
        SELECT 
          (SELECT COUNT(*) FROM usuarios) as totalUsuarios,
          (SELECT COUNT(*) FROM usuarios u INNER JOIN estudiantes e ON u.id = e.usuario_id WHERE u.rol = 'estudiante' AND u.estado = 'validado') as estudiantesActivos,
          (SELECT COUNT(*) FROM justificaciones WHERE estado = 'pendiente') as justificacionesPendientes,
          (SELECT COUNT(*) FROM auditoria WHERE descripcion LIKE '%reporte%' AND DATE(fecha_accion) >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)) as reportesGenerados,
          (SELECT COUNT(*) FROM asistencias WHERE fecha = CURDATE()) as asistenciasHoy,
          (SELECT COUNT(*) FROM suplentes WHERE activo = 1) as suplentesActivos
      `;
      
      const statsResult = await database.query(statsQuery);
      
      const data = statsResult[0] || {};
      const totalUsuarios = data.totalUsuarios || 0;
      const estudiantesActivos = data.estudiantesActivos || 0;
      const justificacionesPendientes = data.justificacionesPendientes || 0;
      const reportesGenerados = data.reportesGenerados || 0;
      const asistenciasHoy = data.asistenciasHoy || 0;
      const suplentesActivos = data.suplentesActivos || 0;
      
      // Faltas hoy = estudiantes validados que no asistieron hoy
      // Garantizar que no dé negativo
      const faltasHoy = Math.max(0, estudiantesActivos - asistenciasHoy);
      
      const payload = {
        totalUsuarios: parseInt(totalUsuarios),
        estudiantesActivos: parseInt(estudiantesActivos),
        justificacionesPendientes: parseInt(justificacionesPendientes),
        reportesGenerados: parseInt(reportesGenerados),
        asistenciasHoy: parseInt(asistenciasHoy),
        faltasHoy: parseInt(faltasHoy),
        suplentesActivos: parseInt(suplentesActivos)
      };

      console.log('📊 [ADMIN] Métricas calculadas para frontend:', payload);

      res.json({
        status: 'SUCCESS',
        data: payload
      });
    } catch (error) {
      console.error('❌ Error obteniendo estadísticas unificadas del dashboard:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // ========== CRUD COMPLETO DE USUARIOS ==========

  // Obtener todos los usuarios
  static async getAllUsers(req, res) {
    try {
      const users = await User.findAll();

      res.json({
        status: 'SUCCESS',
        data: users
      });
    } catch (error) {
      console.error('Error obteniendo todos los usuarios:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Obtener usuario por ID con toda su información (Optimizado con LEFT JOIN completo para BD v2)
  static async getUserById(req, res) {
    try {
      const { userId } = req.params;
      console.log('🔍 Obteniendo usuario por ID:', userId);

      const rows = await database.query(
        `SELECT 
          u.id AS id,
          u.email AS email,
          u.matricula AS matricula,
          u.rol AS rol,
          u.estado AS estado,
          u.fecha_registro AS fecha_registro,
          e.id AS estudiante_id,
          e.nombre AS nombre,
          e.apellidos AS apellidos,
          e.fecha_nacimiento AS fecha_nacimiento,
          e.telefono AS telefono,
          e.grado AS grado,
          e.jornada AS jornada,
          e.estrato AS estrato,
          e.codigo_qr AS codigo_qr,
          a.id AS acudiente_id,
          a.nombre AS acudiente_nombre,
          a.apellidos AS acudiente_apellidos,
          a.cedula AS acudiente_cedula,
          a.telefono AS acudiente_telefono,
          a.email AS acudiente_email
        FROM usuarios u
        LEFT JOIN estudiantes e ON u.id = e.usuario_id
        LEFT JOIN acudientes a ON e.id = a.estudiante_id
        WHERE u.id = ?`,
        [userId]
      );

      if (!rows || rows.length === 0) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Usuario no encontrado'
        });
      }

      const row = rows[0];
      console.log('👤 Usuario encontrado:', row.email, 'Rol:', row.rol);

      let acudiente = null;
      if (row.acudiente_id) {
        acudiente = {
          id: row.acudiente_id,
          estudiante_id: row.estudiante_id,
          nombre: row.acudiente_nombre,
          apellidos: row.acudiente_apellidos,
          cedula: row.acudiente_cedula,
          telefono: row.acudiente_telefono,
          email: row.acudiente_email
        };
      }

      const userData = {
        id: row.id,
        email: row.email,
        matricula: row.matricula,
        rol: row.rol,
        estado: row.estado,
        fecha_registro: row.fecha_registro,
        usuario_id: row.id,
        // Estudiante details
        nombre: row.nombre || '',
        apellidos: row.apellidos || '',
        telefono: row.telefono || '',
        fecha_nacimiento: row.fecha_nacimiento || null,
        grado: row.grado || '',
        jornada: row.jornada || '',
        estrato: row.estrato || null,
        codigo_qr: row.codigo_qr || '',
        estudiante_id: row.estudiante_id || null,
        // Acudiente details
        acudiente_id: row.acudiente_id || null,
        acudiente: acudiente,
        acudiente_nombre: row.acudiente_nombre || '',
        acudiente_apellidos: row.acudiente_apellidos || '',
        acudiente_cedula: row.acudiente_cedula || '',
        acudiente_telefono: row.acudiente_telefono || '',
        acudiente_email: row.acudiente_email || ''
      };

      res.json({
        status: 'SUCCESS',
        data: userData
      });

    } catch (error) {
      console.error('❌ Error obteniendo usuario por ID:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Crear usuario manualmente (cualquier rol)
  static async createUser(req, res) {
    try {
      const { email, matricula, password, rol } = req.body;

      // Verificar que no exista el email o matrícula
      const existingEmail = await User.findByEmail(email);
      if (existingEmail) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'El email ya está registrado'
        });
      }

      if (matricula) {
        const existingMatricula = await User.findByMatricula(matricula);
        if (existingMatricula) {
          return res.status(400).json({
            status: 'ERROR',
            message: 'La matrícula ya está registrada'
          });
        }
      }

      const newUser = await User.create({
        email,
        matricula,
        password,
        rol
      });

      // Si es estudiante, también necesitará datos adicionales
      if (rol === 'estudiante') {
        // Para simplificar, directamente lo validamos
        await User.updateStatus(newUser.id, 'validado');
      } else {
        // Para otros roles, directamente validados
        await User.updateStatus(newUser.id, 'validado');
      }

      // Registrar en auditoría
      await database.query(
        `INSERT INTO auditoria (usuario_id, tabla_afectada, accion, registro_id, descripcion)
         VALUES (?, 'usuarios', 'CREATE', ?, ?)`,
        [req.user.id, newUser.id, `Creación manual de usuario ${rol}: ${email}`]
      );

      res.status(201).json({
        status: 'SUCCESS',
        message: 'Usuario creado exitosamente',
        data: newUser
      });
    } catch (error) {
      console.error('Error creando usuario:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Actualizar usuario - VERSIÓN COMPLETA CON TRANSACCIONES ATÓMICAS V2
  static async updateUser(req, res) {
    const connection = await database.getConnection();
    try {
      console.log('🔄 [TRANSACCIÓN] Iniciando actualización de usuario:', req.params.userId);
      console.log('📋 Datos a actualizar:', req.body);
      
      const { userId } = req.params;
      const { 
        nombre, apellidos, email, matricula, rol, password, estado, telefono, grado, jornada, estrato, fecha_nacimiento,
        acudiente_nombre, acudiente_apellidos, acudiente_cedula, acudiente_telefono, acudiente_email
      } = req.body;

      // Iniciar Transacción
      await connection.beginTransaction();

      // Verificar que el usuario existe
      const [userRows] = await connection.query(
        'SELECT * FROM usuarios WHERE id = ?',
        [userId]
      );

      if (!userRows || userRows.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          status: 'ERROR',
          message: 'Usuario no encontrado'
        });
      }

      const existingUser = userRows[0];
      const currentRol = rol !== undefined && rol !== null && rol !== '' ? rol : existingUser.rol;

      // 1. Construir actualización dinámica para tabla 'usuarios'
      const userUpdates = [];
      const userValues = [];

      if (email !== undefined && email !== null && email !== '') {
        userUpdates.push('email = ?');
        userValues.push(email.trim());
      }
      
      if (matricula !== undefined && matricula !== null && matricula !== '') {
        userUpdates.push('matricula = ?');
        userValues.push(matricula.trim());
      }

      if (rol !== undefined && rol !== null && rol !== '') {
        userUpdates.push('rol = ?');
        userValues.push(rol);
      }

      if (estado !== undefined && estado !== null && estado !== '') {
        userUpdates.push('estado = ?');
        userValues.push(estado);
      }

      if (password !== undefined && password !== null && password !== '') {
        const bcrypt = require('bcrypt');
        const hashedPassword = await bcrypt.hash(password, 12);
        userUpdates.push('password = ?');
        userValues.push(hashedPassword);
      }

      // Ejecutar actualización de usuarios si hay campos
      if (userUpdates.length > 0) {
        userValues.push(userId);
        await connection.query(
          `UPDATE usuarios SET ${userUpdates.join(', ')} WHERE id = ?`,
          userValues
        );
      }

      // 2. Si el rol resultante es 'estudiante', gestionar tabla 'estudiantes'
      if (currentRol === 'estudiante') {
        const [studentRows] = await connection.query(
          'SELECT id FROM estudiantes WHERE usuario_id = ?',
          [userId]
        );

        const studentUpdates = [];
        const studentValues = [];

        if (nombre !== undefined && nombre !== null && nombre !== '') {
          studentUpdates.push('nombre = ?');
          studentValues.push(nombre.trim());
        }
        if (apellidos !== undefined && apellidos !== null && apellidos !== '') {
          studentUpdates.push('apellidos = ?');
          studentValues.push(apellidos.trim());
        }
        if (telefono !== undefined && telefono !== null && telefono !== '') {
          studentUpdates.push('telefono = ?');
          studentValues.push(telefono.trim());
        }
        if (grado !== undefined && grado !== null && grado !== '') {
          studentUpdates.push('grado = ?');
          studentValues.push(grado.trim());
        }
        if (jornada !== undefined && jornada !== null && jornada !== '') {
          studentUpdates.push('jornada = ?');
          const finalValue = mapToDatabase(jornada.trim());
          studentValues.push(finalValue);
        }
        if (estrato !== undefined && estrato !== null && estrato !== '') {
          studentUpdates.push('estrato = ?');
          studentValues.push(parseInt(estrato));
        }
        if (fecha_nacimiento !== undefined && fecha_nacimiento !== null && fecha_nacimiento !== '') {
          studentUpdates.push('fecha_nacimiento = ?');
          studentValues.push(fecha_nacimiento);
        }

        let studentIdValue;

        if (studentRows && studentRows.length > 0) {
          studentIdValue = studentRows[0].id;
          // Actualizar registro existente
          if (studentUpdates.length > 0) {
            studentValues.push(userId);
            await connection.query(
              `UPDATE estudiantes SET ${studentUpdates.join(', ')} WHERE usuario_id = ?`,
              studentValues
            );
          }
        } else {
          // Insertar registro nuevo con valores por defecto si no existiera
          const codigoQR = `QR_EST_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
          const insertFields = ['usuario_id', 'nombre', 'apellidos', 'fecha_nacimiento', 'grado', 'jornada', 'estrato', 'codigo_qr'];
          const insertPlaceholders = ['?', '?', '?', '?', '?', '?', '?', '?'];
          const insertValues = [
            userId,
            (nombre || '').trim(),
            (apellidos || '').trim(),
            fecha_nacimiento || '2000-01-01',
            (grado || 'Sin asignar').trim(),
            jornada ? mapToDatabase(jornada.trim()) : 'Mañana',
            estrato ? parseInt(estrato) : 1,
            codigoQR
          ];

          if (telefono !== undefined && telefono !== null && telefono !== '') {
            insertFields.push('telefono');
            insertPlaceholders.push('?');
            insertValues.push(telefono.trim());
          }

          const [insertResult] = await connection.query(
            `INSERT INTO estudiantes (${insertFields.join(', ')}) VALUES (${insertPlaceholders.join(', ')})`,
            insertValues
          );
          studentIdValue = insertResult.insertId;
        }

        // 3. Gestionar tabla 'acudientes'
        if (
          (acudiente_nombre !== undefined && acudiente_nombre !== null && acudiente_nombre !== '') ||
          (acudiente_apellidos !== undefined && acudiente_apellidos !== null && acudiente_apellidos !== '') ||
          (acudiente_cedula !== undefined && acudiente_cedula !== null && acudiente_cedula !== '')
        ) {
          const [acudienteRows] = await connection.query(
            'SELECT id FROM acudientes WHERE estudiante_id = ?',
            [studentIdValue]
          );

          if (acudienteRows && acudienteRows.length > 0) {
            // Actualizar acudiente existente
            const acudienteUpdates = [];
            const acudienteValues = [];

            if (acudiente_nombre !== undefined && acudiente_nombre !== null && acudiente_nombre !== '') {
              acudienteUpdates.push('nombre = ?');
              acudienteValues.push(acudiente_nombre.trim());
            }
            if (acudiente_apellidos !== undefined && acudiente_apellidos !== null && acudiente_apellidos !== '') {
              acudienteUpdates.push('apellidos = ?');
              acudienteValues.push(acudiente_apellidos.trim());
            }
            if (acudiente_cedula !== undefined && acudiente_cedula !== null && acudiente_cedula !== '') {
              acudienteUpdates.push('cedula = ?');
              acudienteValues.push(acudiente_cedula.trim());
            }
            if (acudiente_telefono !== undefined && acudiente_telefono !== null && acudiente_telefono !== '') {
              acudienteUpdates.push('telefono = ?');
              acudienteValues.push(acudiente_telefono.trim());
            }
            if (acudiente_email !== undefined && acudiente_email !== null && acudiente_email !== '') {
              acudienteUpdates.push('email = ?');
              acudienteValues.push(acudiente_email.trim());
            }

            if (acudienteUpdates.length > 0) {
              acudienteValues.push(acudienteRows[0].id);
              await connection.query(
                `UPDATE acudientes SET ${acudienteUpdates.join(', ')} WHERE id = ?`,
                acudienteValues
              );
            }
          } else {
            // Crear nuevo acudiente
            await connection.query(
              `INSERT INTO acudientes (estudiante_id, nombre, apellidos, cedula, telefono, email) 
               VALUES (?, ?, ?, ?, ?, ?)`,
              [
                studentIdValue,
                (acudiente_nombre || '').trim(),
                (acudiente_apellidos || '').trim(),
                (acudiente_cedula || '').trim(),
                (acudiente_telefono || '').trim(),
                (acudiente_email || '').trim()
              ]
            );
          }
        }
      }

      // Confirmar Transacción
      await connection.commit();
      console.log('✅ [TRANSACCIÓN] Usuario y relaciones actualizadas con éxito');

      // Registrar auditoría después de la transacción
      try {
        await database.query(
          `INSERT INTO auditoria (usuario_id, tabla_afectada, accion, registro_id, descripcion)
           VALUES (?, 'usuarios', 'UPDATE', ?, ?)`,
          [req.user.id, userId, `Actualización del usuario ${email || existingUser.email}`]
        );
      } catch (auditError) {
        console.warn('⚠️ Error registrando en auditoría (no crítico):', auditError.message);
      }

      res.json({
        status: 'SUCCESS',
        message: 'Usuario actualizado exitosamente',
        data: { id: userId }
      });

    } catch (error) {
      // Revertir Transacción en caso de fallo
      await connection.rollback();
      console.error('💥 [TRANSACCIÓN] Error actualizando usuario, rollback ejecutado:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor al actualizar el usuario',
        error: error.message
      });
    } finally {
      // Liberar conexión al pool
      connection.release();
    }
  }

  // Eliminar usuario
  static async deleteUser(req, res) {
    try {
      const { userId } = req.params;

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Usuario no encontrado'
        });
      }

      // 🔒 PROTECCIÓN 1: No permitir eliminar admin
      if (user.rol === 'admin') {
        return res.status(403).json({
          status: 'ERROR',
          message: 'No se puede eliminar una cuenta de administrador'
        });
      }

      // 🔒 PROTECCIÓN 2: No permitir que el admin se elimine a sí mismo
      if (userId == req.user.id) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'No puedes eliminar tu propia cuenta'
        });
      }

      // Registrar en auditoría antes de eliminar
      await database.query(
        `INSERT INTO auditoria (usuario_id, tabla_afectada, accion, registro_id, descripcion)
         VALUES (?, 'usuarios', 'DELETE', ?, ?)`,
        [req.user.id, userId, `Eliminación de usuario: ${user.email} (${user.rol})`]
      );

      await User.delete(userId);

      res.json({
        status: 'SUCCESS',
        message: 'Usuario eliminado exitosamente'
      });
    } catch (error) {
      console.error('Error eliminando usuario:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // ========== CRUD DE ESTUDIANTES ==========

  // Obtener estudiante completo con toda su información
  static async getStudentComplete(req, res) {
    try {
      const { studentId } = req.params;

      const student = await Student.findById(studentId);
      if (!student) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Estudiante no encontrado'
        });
      }

      // Obtener asistencias recientes
      const recentAttendance = await Attendance.findByStudentId(studentId, 10);

      // Obtener justificaciones
      const justifications = await Justification.findByStudentId(studentId);

      res.json({
        status: 'SUCCESS',
        data: {
          estudiante: student,
          asistencias_recientes: recentAttendance,
          justificaciones: justifications
        }
      });
    } catch (error) {
      console.error('Error obteniendo información completa del estudiante:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Obtener estudiantes por estado con filtros
  static async getStudentsByStatus(req, res) {
    try {
      const { estado } = req.query;

      // Usar el mismo método que secretaría para incluir todos los roles
      if (estado) {
        const allowedRoles = ['estudiante', 'docente', 'alfabetizador'];
        const users = await User.findByStatusAndRoles(estado, allowedRoles);

        res.json({
          status: 'SUCCESS',
          data: users
        });
      } else {
        // Si no se especifica estado, obtener todos los usuarios con esos roles
        const users = await User.findAll();
        const filteredUsers = users.filter(u => ['estudiante', 'docente', 'alfabetizador'].includes(u.rol));

        res.json({
          status: 'SUCCESS',
          data: filteredUsers
        });
      }
    } catch (error) {
      console.error('Error obteniendo estudiantes por estado:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Validar o rechazar estudiante
  static async validateStudent(req, res) {
    const { studentId } = req.params;
    const { observaciones, accion, comentario } = req.body;
    
    if (!studentId) {
      return res.status(400).json({
        status: 'ERROR',
        message: 'ID de estudiante requerido'
      });
    }
    
    const finalAction = accion || 'validar'; 
    const finalComment = comentario || observaciones || '';

    try {
      // Verificar que el estudiante existe
      const student = await database.query(
        'SELECT * FROM usuarios WHERE id = ? AND rol = "estudiante"',
        [studentId]
      );

      if (!student || student.length === 0) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Estudiante no encontrado'
        });
      }

      const studentData = student[0];
      let studentName = studentData.email;
      let studentLastname = '';
      
      try {
        const studentDetails = await database.query(
          'SELECT nombre, apellidos FROM estudiantes WHERE usuario_id = ?',
          [studentId]
        );
        if (studentDetails && studentDetails.length > 0) {
          studentName = studentDetails[0].nombre || studentData.email;
          studentLastname = studentDetails[0].apellidos || '';
        }
      } catch (detailsError) {
        console.warn('⚠️ Error obteniendo detalles del estudiante:', detailsError.message);
      }

      const newStatus = finalAction === 'rechazar' ? 'rechazado' : 'validado';
      const actionDescription = finalAction === 'rechazar' ? 'rechazado' : 'validado';

      const updateResult = await database.query(
        'UPDATE usuarios SET estado = ? WHERE id = ?',
        [newStatus, studentId]
      );

      if (!updateResult || updateResult.affectedRows === 0) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'No se pudo actualizar el estado del usuario'
        });
      }

      // Registrar en auditoría
      try {
        await database.query(
          'INSERT INTO auditoria (usuario_id, accion, descripcion, fecha_accion) VALUES (?, ?, ?, NOW())',
          [req.user.id, finalAction === 'rechazar' ? 'RECHAZAR_ESTUDIANTE' : 'VALIDAR_ESTUDIANTE', `Estudiante ${studentName} ${studentLastname} ${actionDescription}. ${finalComment}`]
        );
      } catch (auditError) {
        console.warn('⚠️ No se pudo registrar en auditoría:', auditError.message);
      }

      res.json({
        status: 'SUCCESS',
        message: `Estudiante ${actionDescription} exitosamente`,
        data: {
          id: studentId,
          estado: newStatus,
          accion: finalAction
        }
      });
    } catch (error) {
      console.error('❌ Error procesando estudiante:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Rechazar estudiante
  static async rejectStudent(req, res) {
    try {
      const { studentId } = req.params;
      const { observaciones } = req.body;

      // Verificar que el estudiante existe
      const student = await database.query(
        'SELECT * FROM usuarios WHERE id = ? AND rol = "estudiante"',
        [studentId]
      );

      if (!student || student.length === 0) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Estudiante no encontrado'
        });
      }

      // Actualizar estado a rechazado
      await database.query(
        'UPDATE usuarios SET estado = ? WHERE id = ?',
        ['rechazado', studentId]
      );

      // Registrar en auditoría
      await database.query(
        'INSERT INTO auditoria (usuario_id, accion, descripcion, fecha_accion) VALUES (?, ?, ?, NOW())',
        [req.user.id, 'RECHAZAR_ESTUDIANTE', `Estudiante ${student[0].nombre} ${student[0].apellidos} rechazado. ${observaciones || ''}`]
      );

      res.json({
        status: 'SUCCESS',
        message: 'Estudiante rechazado exitosamente'
      });
    } catch (error) {
      console.error('Error rechazando estudiante:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Reiniciar todas las contraseñas a matrícula (Optimizado con concurrencia controlada)
  static async resetAllPasswords(req, res) {
    try {
      console.log('🔒 [ADMIN] Iniciando proceso masivo de reinicio de contraseñas...');
      const students = await database.query(
        'SELECT u.id, u.matricula FROM usuarios u WHERE u.rol = "estudiante" AND u.matricula IS NOT NULL'
      );

      if (students.length === 0) {
        return res.json({
          status: 'SUCCESS',
          message: 'No hay estudiantes registrados con matrícula'
        });
      }

      // Hashing y actualización concurrente controlada (lotes de 5)
      const concurrencyLimit = 5;
      let resetCount = 0;
      
      const chunks = [];
      for (let i = 0; i < students.length; i += concurrencyLimit) {
        chunks.push(students.slice(i, i + concurrencyLimit));
      }

      for (const chunk of chunks) {
        await Promise.all(chunk.map(async (student) => {
          try {
            await User.updatePassword(student.id, student.matricula);
            resetCount++;
          } catch (error) {
            console.error(`❌ [ADMIN] Error reseteando contraseña para usuario ${student.id}:`, error);
          }
        }));
      }

      console.log(`✅ [ADMIN] Reinicio masivo completado. ${resetCount} contraseñas actualizadas.`);

      // Registrar en auditoría
      await database.query(
        `INSERT INTO auditoria (usuario_id, tabla_afectada, accion, registro_id, descripcion)
         VALUES (?, 'usuarios', 'UPDATE', NULL, ?)`,
        [req.user.id, `Reinicio masivo de contraseñas. ${resetCount} contraseñas reiniciadas.`]
      );

      res.json({
        status: 'SUCCESS',
        message: `${resetCount} contraseñas reiniciadas exitosamente`
      });
    } catch (error) {
      console.error('Error en reinicio masivo de contraseñas:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Regenerar todos los códigos de barras (Optimizado con transacciones)
  static async regenerateAllBarcodes(req, res) {
    let connection;
    try {
      console.log('🔄 [ADMIN] Iniciando regeneración masiva de códigos QR/barras...');
      const students = await database.query(
        'SELECT e.id, e.usuario_id, u.matricula FROM estudiantes e JOIN usuarios u ON e.usuario_id = u.id'
      );

      if (students.length === 0) {
        return res.json({
          status: 'SUCCESS',
          message: 'No hay estudiantes registrados para regenerar códigos'
        });
      }

      // Obtener conexión para transacción
      connection = await database.getConnection();
      await connection.beginTransaction();

      let updateCount = 0;
      for (const student of students) {
        const newQRCode = `QR_EST_${student.id}_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        await connection.execute(
          'UPDATE estudiantes SET codigo_qr = ? WHERE id = ?',
          [newQRCode, student.id]
        );
        updateCount++;
      }

      await connection.commit();
      console.log(`✅ [ADMIN] Transacción confirmada. ${updateCount} códigos actualizados.`);

      // Registrar en auditoría
      await database.query(
        `INSERT INTO auditoria (usuario_id, tabla_afectada, accion, registro_id, descripcion)
         VALUES (?, 'estudiantes', 'UPDATE', NULL, ?)`,
        [req.user.id, `Regeneración masiva de códigos de barras. ${updateCount} códigos regenerados.`]
      );

      res.json({
        status: 'SUCCESS',
        message: `${updateCount} códigos de barras regenerados exitosamente`
      });
    } catch (error) {
      console.error('❌ Error en regeneración masiva de códigos:', error);
      if (connection) {
        try {
          await connection.rollback();
          console.log('🔄 [ADMIN] Transacción revertida.');
        } catch (rollbackError) {
          console.error('❌ Error ejecutando rollback:', rollbackError);
        }
      }
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    } finally {
      if (connection) {
        connection.release();
      }
    }
  }

  // ========== GESTIÓN DE BASE DE DATOS ==========

  // Exportar datos de estudiantes
  static async exportStudentsData(req, res) {
    try {
      const students = await database.query(
        `SELECT u.email, u.matricula, u.estado, u.fecha_registro,
                e.nombre, e.apellidos, e.fecha_nacimiento, e.telefono,
                e.grado, e.jornada, e.estrato, e.codigo_qr,
                a.nombre as acudiente_nombre, a.apellidos as acudiente_apellidos,
                a.cedula as acudiente_cedula, a.telefono as acudiente_telefono,
                a.email as acudiente_email
         FROM usuarios u
         JOIN estudiantes e ON u.id = e.usuario_id
         LEFT JOIN acudientes a ON e.id = a.estudiante_id
         ORDER BY e.grado, e.nombre`
      );

      // Registrar en auditoría
      await database.query(
        `INSERT INTO auditoria (usuario_id, tabla_afectada, accion, registro_id, descripcion)
         VALUES (?, 'estudiantes', 'EXPORT', NULL, ?)`,
        [req.user.id, `Exportación de datos de ${students.length} estudiantes`]
      );

      res.json({
        status: 'SUCCESS',
        message: 'Datos exportados exitosamente',
        data: students
      });
    } catch (error) {
      console.error('Error exportando datos:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Obtener respaldo de configuraciones
  static async exportDatabaseConfig(req, res) {
    try {
      const config = await database.query('SELECT * FROM configuraciones');

      res.json({
        status: 'SUCCESS',
        data: config
      });
    } catch (error) {
      console.error('Error obteniendo configuraciones:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // ========== JUSTIFICACIONES ADMIN ==========

  // Obtener todas las justificaciones
  static async getAllJustifications(req, res) {
    try {
      const { estado, fecha_inicio, fecha_fin } = req.query;

      let justifications;
      if (estado) {
        justifications = await Justification.findByStatus(estado);
      } else if (fecha_inicio && fecha_fin) {
        justifications = await Justification.findByDateRange(fecha_inicio, fecha_fin);
      } else {
        justifications = await Justification.findRecent(100);
      }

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

  // Eliminar justificación
  static async deleteJustification(req, res) {
    try {
      const { justificationId } = req.params;

      const justification = await Justification.findById(justificationId);
      if (!justification) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Justificación no encontrada'
        });
      }

      // Registrar en auditoría antes de eliminar
      await database.query(
        `INSERT INTO auditoria (usuario_id, tabla_afectada, accion, registro_id, descripcion)
         VALUES (?, 'justificaciones', 'DELETE', ?, ?)`,
        [req.user.id, justificationId, `Eliminación de justificación de ${justification.nombre} ${justification.apellidos}`]
      );

      await Justification.delete(justificationId);

      res.json({
        status: 'SUCCESS',
        message: 'Justificación eliminada exitosamente'
      });
    } catch (error) {
      console.error('Error eliminando justificación:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // ========== AUDITORÍA ==========

  // Obtener registro de auditoría
  static async getAuditLog(req, res) {
    try {
      const { fecha_inicio, fecha_fin, usuario_id, tabla } = req.query;
      
      let query = `
        SELECT a.*, u.email as usuario_email, u.rol as usuario_rol
        FROM auditoria a
        LEFT JOIN usuarios u ON a.usuario_id = u.id
        WHERE 1=1
      `;
      const params = [];

      if (fecha_inicio && fecha_fin) {
        query += ' AND DATE(a.fecha_accion) BETWEEN ? AND ?';
        params.push(fecha_inicio, fecha_fin);
      }

      if (usuario_id) {
        query += ' AND a.usuario_id = ?';
        params.push(usuario_id);
      }

      if (tabla) {
        query += ' AND a.tabla_afectada = ?';
        params.push(tabla);
      }

      query += ' ORDER BY a.fecha_accion DESC LIMIT 1000';

      const auditLog = await database.query(query, params);

      res.json({
        status: 'SUCCESS',
        data: auditLog
      });
    } catch (error) {
      console.error('Error obteniendo registro de auditoría:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // ========== ESTADÍSTICAS AVANZADAS ==========

  // Obtener estadísticas generales del sistema
  static async getGeneralStatistics(req, res) {
    try {
      const [
        userStats,
        attendanceStats,
        justificationStats,
        studentStats
      ] = await Promise.all([
        database.query(`
          SELECT 
            COUNT(*) as total_usuarios,
            SUM(CASE WHEN rol = 'estudiante' THEN 1 ELSE 0 END) as estudiantes,
            SUM(CASE WHEN rol = 'alfabetizador' THEN 1 ELSE 0 END) as alfabetizadores,
            SUM(CASE WHEN rol = 'docente' THEN 1 ELSE 0 END) as docentes,
            SUM(CASE WHEN rol = 'secretaria' THEN 1 ELSE 0 END) as secretarias,
            SUM(CASE WHEN rol = 'admin' THEN 1 ELSE 0 END) as admins,
            SUM(CASE WHEN estado = 'validado' THEN 1 ELSE 0 END) as validados,
            SUM(CASE WHEN estado = 'pendiente' THEN 1 ELSE 0 END) as pendientes
          FROM usuarios
        `),
        Attendance.getGeneralStats(),
        Justification.getStatistics(),
        Student.getStatistics()
      ]);

      res.json({
        status: 'SUCCESS',
        data: {
          usuarios: userStats[0],
          asistencias: attendanceStats,
          justificaciones: justificationStats,
          estudiantes: studentStats
        }
      });
    } catch (error) {
      console.error('Error obteniendo estadísticas generales:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // ========== GESTIÓN UNIFICADA DE ALFABETIZADORES (ADMIN) ==========

  // Obtener lista completa de alfabetizadores con sus sesiones de trabajo
  static async getAlfabetizadoresCompleto(req, res) {
    try {
      console.log('🔍 [ADMIN] Obteniendo lista completa de alfabetizadores...');

      const query = `
        SELECT 
          u.id as usuario_id,
          u.email,
          u.estado,
          u.fecha_registro,
          u.ultimo_login,
          -- Información de sesiones de trabajo (resumen)
          COALESCE(COUNT(st.id), 0) as total_sesiones,
          COALESCE(SUM(
            CASE WHEN st.hora_fin IS NOT NULL 
            THEN TIMESTAMPDIFF(MINUTE, st.hora_inicio, st.hora_fin) 
            ELSE 0 END
          ), 0) as total_minutos_trabajados,
          COALESCE(MAX(st.fecha), 'Nunca') as ultima_sesion,
          -- Sesiones activas (sin hora de fin)
          COALESCE(SUM(
            CASE WHEN st.hora_fin IS NULL THEN 1 ELSE 0 END
          ), 0) as sesiones_activas
        FROM usuarios u
        LEFT JOIN sesiones_trabajo st ON u.id = st.usuario_id
        WHERE u.rol = 'alfabetizador'
        GROUP BY u.id, u.email, u.estado, u.fecha_registro, u.ultimo_login
        ORDER BY u.fecha_registro DESC
      `;

      const alfabetizadores = await database.query(query);
      console.log('✅ [ADMIN] Alfabetizadores obtenidos:', alfabetizadores.length);
      
      // DEBUG: Mostrar datos crudos del primer alfabetizador
      if (alfabetizadores.length > 0) {
        console.log('📊 [DEBUG] Primer alfabetizador (datos crudos):', JSON.stringify(alfabetizadores[0], null, 2));
      }

      // Formatear los datos
      const alfabetizadoresFormateados = alfabetizadores.map(alfa => {
        const formateado = {
          ...alfa,
          total_horas_trabajadas: Math.round(alfa.total_minutos_trabajados / 60 * 100) / 100,
          nombre_display: alfa.email.split('@')[0],
          estado_sesion: alfa.sesiones_activas > 0 ? 'ACTIVO' : 'INACTIVO'
        };
        console.log('📊 [DEBUG] Alfabetizador formateado:', formateado.email, {
          sesiones: formateado.total_sesiones,
          horas: formateado.total_horas_trabajadas,
          ultima: formateado.ultima_sesion,
          estado: formateado.estado_sesion
        });
        return formateado;
      });

      res.json({
        status: 'SUCCESS',
        data: {
          total: alfabetizadoresFormateados.length,
          alfabetizadores: alfabetizadoresFormateados
        }
      });

    } catch (error) {
      console.error('❌ [ADMIN] Error obteniendo alfabetizadores:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        details: error.message
      });
    }
  }

  // Eliminar alfabetizador completo (solo admin)
  static async eliminarAlfabetizador(req, res) {
    try {
      const { alfabetizadorId } = req.params;
      console.log('🗑️ [ADMIN] Eliminando alfabetizador:', alfabetizadorId);

      // Verificar que existe y es alfabetizador
      const alfabetizador = await database.query(
        'SELECT email FROM usuarios WHERE id = ? AND rol = ?',
        [alfabetizadorId, 'alfabetizador']
      );

      if (!alfabetizador || alfabetizador.length === 0) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Alfabetizador no encontrado'
        });
      }

      // Eliminar todas las sesiones de trabajo primero (referencial integrity)
      await database.query(
        'DELETE FROM sesiones_trabajo WHERE usuario_id = ?',
        [alfabetizadorId]
      );

      // Eliminar el usuario
      await database.query(
        'DELETE FROM usuarios WHERE id = ?',
        [alfabetizadorId]
      );

      console.log('✅ [ADMIN] Alfabetizador eliminado exitosamente:', alfabetizador[0].email);

      res.json({
        status: 'SUCCESS',
        message: 'Alfabetizador y todos sus registros eliminados exitosamente',
        data: {
          email: alfabetizador[0].email
        }
      });

    } catch (error) {
      console.error('❌ [ADMIN] Error eliminando alfabetizador:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        details: error.message
      });
    }
  }

  // Obtener sesiones de trabajo detalladas de un alfabetizador específico
  static async getSesionesAlfabetizador(req, res) {
    try {
      const { alfabetizadorId } = req.params;
      console.log('🔍 [ADMIN] Obteniendo sesiones del alfabetizador:', alfabetizadorId);

      const query = `
        SELECT 
          st.id,
          st.fecha,
          st.hora_inicio,
          st.hora_fin,
          st.tipo_sesion,
          CASE 
            WHEN st.hora_fin IS NOT NULL 
            THEN TIMESTAMPDIFF(MINUTE, st.hora_inicio, st.hora_fin) 
            ELSE NULL 
          END as duracion_minutos,
          CASE 
            WHEN st.hora_fin IS NULL THEN 'ACTIVO'
            ELSE 'FINALIZADO'
          END as estado,
          -- Contar estudiantes atendidos
          COALESCE(
            (SELECT COUNT(DISTINCT a.estudiante_id)
             FROM asistencias a
             WHERE a.registrado_por = st.usuario_id
             AND a.fecha = st.fecha
            ), 0
          ) as estudiantes_atendidos
        FROM sesiones_trabajo st
        WHERE st.usuario_id = ?
        ORDER BY st.fecha DESC, st.hora_inicio DESC
      `;

      const sesiones = await database.query(query, [alfabetizadorId]);
      console.log('✅ [ADMIN] Sesiones obtenidas:', sesiones.length);

      res.json({
        status: 'SUCCESS',
        data: {
          total: sesiones.length,
          sesiones: sesiones
        }
      });

    } catch (error) {
      console.error('❌ [ADMIN] Error obteniendo sesiones del alfabetizador:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        details: error.message
      });
    }
  }

  // Exportar datos de trabajo de un alfabetizador a CSV
  static async exportarDatosAlfabetizador(req, res) {
    try {
      const { alfabetizadorId } = req.params;
      console.log('📊 [ADMIN] Exportando datos del alfabetizador:', alfabetizadorId);

      // Obtener información del alfabetizador
      const alfabetizador = await database.query(
        'SELECT email FROM usuarios WHERE id = ? AND rol = ?',
        [alfabetizadorId, 'alfabetizador']
      );

      if (!alfabetizador || alfabetizador.length === 0) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Alfabetizador no encontrado'
        });
      }

      // Obtener todas las sesiones
      const sesiones = await database.query(`
        SELECT 
          st.fecha,
          st.hora_inicio,
          st.hora_fin,
          st.tipo_sesion,
          CASE 
            WHEN st.hora_fin IS NOT NULL 
            THEN TIMESTAMPDIFF(MINUTE, st.hora_inicio, st.hora_fin) 
            ELSE 0
          END as duracion_minutos,
          CASE 
            WHEN st.hora_fin IS NULL THEN 'ACTIVO'
            ELSE 'FINALIZADO'
          END as estado,
          COALESCE(
            (SELECT COUNT(DISTINCT a.estudiante_id)
             FROM asistencias a
             WHERE a.registrado_por = st.usuario_id
             AND a.fecha = st.fecha
            ), 0
          ) as estudiantes_atendidos
        FROM sesiones_trabajo st
        WHERE st.usuario_id = ?
        ORDER BY st.fecha DESC, st.hora_inicio DESC
      `, [alfabetizadorId]);

      // Generar CSV
      let csvContent = 'Fecha,Hora Inicio,Hora Fin,Tipo Sesion,Duracion (min),Estado,Estudiantes Atendidos\n';
      
      sesiones.forEach(sesion => {
        csvContent += `${sesion.fecha},${sesion.hora_inicio},${sesion.hora_fin || 'N/A'},${sesion.tipo_sesion || 'Normal'},${sesion.duracion_minutos},${sesion.estado},${sesion.estudiantes_atendidos}\n`;
      });

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="alfabetizador_${alfabetizador[0].email}_${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(csvContent);

    } catch (error) {
      console.error('❌ [ADMIN] Error exportando datos del alfabetizador:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        details: error.message
      });
    }
  }

  // ========== GESTIÓN MANUAL DE SESIONES DE TRABAJO ==========

  // Cerrar sesión activa de un alfabetizador manualmente
  static async cerrarSesionManual(req, res) {
    try {
      const { alfabetizadorId } = req.params;
      console.log('🔚 [ADMIN] Cerrando sesión manualmente para alfabetizador:', alfabetizadorId);

      // Verificar que es alfabetizador
      const user = await database.query(
        'SELECT email, rol FROM usuarios WHERE id = ?',
        [alfabetizadorId]
      );

      if (!user || user.length === 0) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Usuario no encontrado'
        });
      }

      if (user[0].rol !== 'alfabetizador') {
        return res.status(400).json({
          status: 'ERROR',
          message: 'El usuario no es un alfabetizador'
        });
      }

      // Buscar sesiones activas
      const sesionesActivas = await database.query(
        'SELECT id, fecha, hora_inicio FROM sesiones_trabajo WHERE usuario_id = ? AND hora_fin IS NULL',
        [alfabetizadorId]
      );

      if (!sesionesActivas || sesionesActivas.length === 0) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'No hay sesiones activas para cerrar'
        });
      }

      // Cerrar todas las sesiones activas
      const sesionesCerradas = [];
      for (const sesion of sesionesActivas) {
        await database.query(
          `UPDATE sesiones_trabajo 
           SET hora_fin = NOW(),
               total_horas = TIMESTAMPDIFF(MINUTE, hora_inicio, NOW()) / 60
           WHERE id = ?`,
          [sesion.id]
        );
        sesionesCerradas.push({
          id: sesion.id,
          fecha: sesion.fecha,
          hora_inicio: sesion.hora_inicio
        });
      }

      console.log(`✅ [ADMIN] ${sesionesCerradas.length} sesión(es) cerrada(s) manualmente`);

      res.json({
        status: 'SUCCESS',
        message: `${sesionesCerradas.length} sesión(es) cerrada(s) exitosamente`,
        data: {
          alfabetizador: user[0].email,
          sesiones_cerradas: sesionesCerradas
        }
      });

    } catch (error) {
      console.error('❌ [ADMIN] Error cerrando sesión manualmente:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        details: error.message
      });
    }
  }

  // Ver todas las sesiones activas en el sistema
  static async getSesionesActivas(req, res) {
    try {
      console.log('🔍 [ADMIN] Obteniendo todas las sesiones activas...');

      const query = `
        SELECT 
          st.id,
          st.usuario_id,
          st.fecha,
          st.hora_inicio,
          st.tipo_sesion,
          u.email as alfabetizador_email,
          TIMESTAMPDIFF(MINUTE, st.hora_inicio, NOW()) as minutos_transcurridos,
          ROUND(TIMESTAMPDIFF(MINUTE, st.hora_inicio, NOW()) / 60, 2) as horas_transcurridas
        FROM sesiones_trabajo st
        INNER JOIN usuarios u ON st.usuario_id = u.id
        WHERE st.hora_fin IS NULL
        ORDER BY st.fecha DESC, st.hora_inicio DESC
      `;

      const sesionesActivas = await database.query(query);
      console.log(`✅ [ADMIN] ${sesionesActivas.length} sesión(es) activa(s) encontrada(s)`);

      res.json({
        status: 'SUCCESS',
        data: {
          total: sesionesActivas.length,
          sesiones: sesionesActivas
        }
      });

    } catch (error) {
      console.error('❌ [ADMIN] Error obteniendo sesiones activas:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        details: error.message
      });
    }
  }

  // ========== CREAR USUARIO COMPLETO (TODOS LOS CAMPOS Y ROLES) ==========
  static async crearUsuarioCompleto(req, res) {
    try {
      console.log('👤 Creando usuario completo...');
      console.log('📋 Datos recibidos:', JSON.stringify(req.body, null, 2));

      const bcrypt = require('bcrypt');
      const {
        // Datos del usuario (OBLIGATORIOS)
        email,
        matricula,
        password,
        rol,
        estado,
        // Datos del estudiante (OPCIONAL - solo para rol estudiante)
        nombre,
        apellidos,
        fecha_nacimiento,
        telefono,
        grado,
        jornada,
        estrato,
        grupo_etnico,
        es_desplazado,
        // Datos del acudiente (OPCIONAL - solo para rol estudiante)
        acudiente_nombre,
        acudiente_apellidos,
        acudiente_cedula,
        acudiente_telefono,
        acudiente_email
      } = req.body;

      // Validaciones básicas
      if (!email || !password || !rol) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'Email, contraseña y rol son obligatorios'
        });
      }

      // Validar rol
      const rolesValidos = ['estudiante', 'alfabetizador', 'docente', 'secretaria', 'coordinador_convivencia', 'admin'];
      if (!rolesValidos.includes(rol)) {
        return res.status(400).json({
          status: 'ERROR',
          message: `Rol inválido. Debe ser uno de: ${rolesValidos.join(', ')}`
        });
      }

      // Validar estado
      const estadosValidos = ['pendiente', 'validado', 'rechazado', 'suspendido'];
      const estadoFinal = estado || 'validado'; // Por defecto validado en creación manual
      if (!estadosValidos.includes(estadoFinal)) {
        return res.status(400).json({
          status: 'ERROR',
          message: `Estado inválido. Debe ser uno de: ${estadosValidos.join(', ')}`
        });
      }

      // Verificar que no exista el email
      const existingEmail = await database.query(
        'SELECT id FROM usuarios WHERE email = ?',
        [email]
      );

      if (existingEmail && existingEmail.length > 0) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'Ya existe un usuario con este email'
        });
      }

      // Verificar matrícula si se proporciona
      if (matricula) {
        const existingMatricula = await database.query(
          'SELECT id FROM usuarios WHERE matricula = ?',
          [matricula]
        );

        if (existingMatricula && existingMatricula.length > 0) {
          return res.status(400).json({
            status: 'ERROR',
            message: 'Ya existe un usuario con esta matrícula'
          });
        }
      }

      // Hash de la contraseña
      const hashedPassword = await bcrypt.hash(password, 10);

      // Crear usuario
      const userResult = await database.query(
        'INSERT INTO usuarios (email, matricula, password, rol, estado) VALUES (?, ?, ?, ?, ?)',
        [email, matricula || null, hashedPassword, rol, estadoFinal]
      );

      const userId = userResult.insertId;
      console.log(`✅ Usuario creado con ID: ${userId}, Rol: ${rol}, Estado: ${estadoFinal}`);

      // Si es estudiante, crear registro en tabla estudiantes
      let estudianteId = null;
      if (rol === 'estudiante') {
        // Validar datos adicionales para estudiantes
        if (!nombre || !apellidos) {
          // Eliminar el usuario creado si faltan datos
          await database.query('DELETE FROM usuarios WHERE id = ?', [userId]);
          return res.status(400).json({
            status: 'ERROR',
            message: 'Para crear un estudiante, nombre y apellidos son obligatorios'
          });
        }

        // Generar código QR único
        const codigoQR = `QR_EST_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

        // Calcular prioridad
        const Student = require('../models/Student');
        const prioridad = Student.calculatePriority(
          grupo_etnico || 'ninguno',
          grado || 'Sin asignar',
          es_desplazado === 'si' || es_desplazado === true
        );

        // Crear registro de estudiante
        const estudianteResult = await database.query(
          `INSERT INTO estudiantes 
           (usuario_id, nombre, apellidos, fecha_nacimiento, telefono, grado, jornada, estrato, codigo_qr, grupo_etnico, es_desplazado, prioridad) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            userId,
            nombre,
            apellidos,
            fecha_nacimiento || null,
            telefono || null,
            grado || 'Sin asignar',
            jornada || 'mañana',
            estrato || 1,
            codigoQR,
            grupo_etnico || 'ninguno',
            es_desplazado === 'si' || es_desplazado === true ? 1 : 0,
            prioridad
          ]
        );

        estudianteId = estudianteResult.insertId;
        console.log(`✅ Estudiante creado con ID: ${estudianteId}`);

        // Crear acudiente si se proporcionaron datos
        if (acudiente_nombre && acudiente_apellidos && acudiente_cedula) {
          try {
            await database.query(
              `INSERT INTO acudientes 
               (estudiante_id, nombre, apellidos, cedula, telefono, email) 
               VALUES (?, ?, ?, ?, ?, ?)`,
              [
                estudianteId,
                acudiente_nombre,
                acudiente_apellidos,
                acudiente_cedula,
                acudiente_telefono || null,
                acudiente_email || null
              ]
            );
            console.log('✅ Acudiente registrado');
          } catch (acudienteError) {
            console.warn('⚠️ Error registrando acudiente:', acudienteError.message);
          }
        }
      }

      // Registrar en auditoría
      await database.query(
        `INSERT INTO auditoria (usuario_id, tabla_afectada, accion, registro_id, descripcion)
         VALUES (?, 'usuarios', 'CREATE', ?, ?)`,
        [req.user.id, userId, `Creación completa de usuario ${rol}: ${email} con estado ${estadoFinal}`]
      );

      res.status(201).json({
        status: 'SUCCESS',
        message: 'Usuario creado exitosamente',
        data: {
          usuario_id: userId,
          estudiante_id: estudianteId,
          email,
          matricula,
          rol,
          estado: estadoFinal
        }
      });

    } catch (error) {
      console.error('❌ Error creando usuario completo:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        error: error.message
      });
    }
  }

  // ========== BÚSQUEDA OPTIMIZADA CON PAGINACIÓN ==========
  
  /**
   * Búsqueda optimizada de usuarios con paginación
   * Idéntica a la de secretaría pero incluye TODOS los usuarios (incluso admin)
   * Soporta filtros múltiples y búsqueda en tiempo real
   */
  static async searchUsers(req, res) {
    try {
      // Parámetros de paginación
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 50;
      const offset = (page - 1) * limit;

      // Parámetros de búsqueda
      const searchTerm = req.query.search || '';
      const estado = req.query.estado || '';
      const rol = req.query.rol || '';
      const grado = req.query.grado || '';
      const jornada = req.query.jornada || '';
      const estrato = req.query.estrato || '';

      console.log('🔍 Búsqueda optimizada (Admin):', {
        page,
        limit,
        searchTerm,
        estado,
        rol,
        grado,
        jornada,
        estrato
      });

      // Construir condiciones WHERE dinámicamente
      let whereConditions = [
        `u.email NOT LIKE '%@qr-prueba.test'`, // Excluir usuarios de prueba QR
        `u.rol != 'admin'` // 🔒 PROTECCIÓN: Excluir admin de listados
      ];
      let params = [];

      // Búsqueda por texto (nombre, apellido, email, matrícula)
      if (searchTerm.trim()) {
        whereConditions.push(`(
          LOWER(e.nombre) LIKE LOWER(?) OR 
          LOWER(e.apellidos) LIKE LOWER(?) OR 
          LOWER(u.email) LIKE LOWER(?) OR 
          LOWER(u.matricula) LIKE LOWER(?) OR
          LOWER(e.grado) LIKE LOWER(?)
        )`);
        const searchPattern = `%${searchTerm}%`;
        params.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
      }

      // Filtro por estado
      if (estado && estado !== 'todos') {
        whereConditions.push('u.estado = ?');
        params.push(estado);
      }

      // Filtro por rol
      if (rol && rol !== 'todos') {
        whereConditions.push('u.rol = ?');
        params.push(rol);
      }

      // Filtro por grado
      if (grado && grado !== 'todos') {
        whereConditions.push('e.grado = ?');
        params.push(grado);
      }

      // Filtro por jornada
      if (jornada && jornada !== 'todos') {
        whereConditions.push('e.jornada = ?');
        params.push(jornada);
      }

      // Filtro por estrato
      if (estrato && estrato !== 'todos') {
        whereConditions.push('e.estrato = ?');
        params.push(parseInt(estrato));
      }

      const whereClause = whereConditions.join(' AND ');

      // Query para contar total de resultados (OPTIMIZADA)
      const countQuery = `
        SELECT SQL_NO_CACHE COUNT(*) as total
        FROM usuarios u USE INDEX (idx_usuarios_rol_estado)
        LEFT JOIN estudiantes e USE INDEX (idx_estudiantes_usuario_id) 
          ON u.id = e.usuario_id
        WHERE ${whereClause}
      `;

      const [countResult] = await database.query(countQuery, params);
      const totalItems = countResult.total;
      const totalPages = Math.ceil(totalItems / limit);

      // Query para obtener datos paginados (OPTIMIZADA con índices)
      const dataQuery = `
        SELECT SQL_NO_CACHE
          u.id as usuario_id, 
          u.email, 
          u.matricula, 
          u.rol, 
          u.estado, 
          u.fecha_registro,
          e.id as estudiante_id, 
          COALESCE(e.nombre, SUBSTRING_INDEX(u.email, '@', 1)) as nombre, 
          COALESCE(e.apellidos, '') as apellidos, 
          e.grado, 
          e.jornada, 
          e.estrato, 
          e.telefono,
          e.foto_perfil,
          u.motivo_rechazo, 
          u.motivo_suspension
        FROM usuarios u USE INDEX (idx_usuarios_rol_estado, idx_usuarios_fecha_registro)
        LEFT JOIN estudiantes e USE INDEX (idx_estudiantes_usuario_id) 
          ON u.id = e.usuario_id
        WHERE ${whereClause}
        ORDER BY 
          FIELD(u.estado, 'pendiente', 'validado', 'suspendido', 'rechazado'),
          e.estrato ASC, 
          u.fecha_registro DESC
        LIMIT ? OFFSET ?
      `;

      const dataParams = [...params, limit, offset];
      const users = await database.query(dataQuery, dataParams);

      console.log(`✅ Búsqueda completada (Admin): ${users.length} usuarios de ${totalItems} totales`);

      // Respuesta con paginación
      res.json({
        status: 'SUCCESS',
        data: users,
        pagination: {
          currentPage: page,
          totalPages: totalPages,
          totalItems: totalItems,
          itemsPerPage: limit,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      });

    } catch (error) {
      console.error('❌ Error en búsqueda optimizada (Admin):', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        details: error.message
      });
    }
  }
}

module.exports = AdminController;
