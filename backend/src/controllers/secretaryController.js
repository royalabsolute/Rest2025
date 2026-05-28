const User = require('../models/User');
const Student = require('../models/Student');
const Justification = require('../models/Justification');
const database = require('../config/database');
const emailService = require('../utils/emailService');
const { getColombiaDate, getColombiaDateTime } = require('../utils/dateHelper');

const normalizeJornada = (jornada) => {
  if (!jornada) return 'Mañana';
  const clean = jornada.trim().toLowerCase();
  if (clean === 'manana' || clean === 'mañana' || clean.startsWith('mañ') || clean.startsWith('man') || clean === 'ma├▒ana') {
    return 'Mañana';
  }
  if (clean === 'tarde' || clean.startsWith('tar')) {
    return 'Tarde';
  }
  return 'Mañana'; // por defecto
};

class SecretaryController {
  // ========== GESTIÓN DE ESTUDIANTES ==========

  // Obtener estudiantes pendientes de validación (ordenados por prioridad)
  static async getPendingStudents(req, res) {
    try {
      // Filtrar solo estudiantes, docentes y alfabetizadores
      const pendingStudents = await User.findByStatusAndRoles('pendiente', ['estudiante', 'docente', 'alfabetizador']);

      res.json({
        status: 'SUCCESS',
        data: pendingStudents
      });
    } catch (error) {
      console.error('Error obteniendo estudiantes pendientes:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Obtener estudiantes validados
  static async getValidatedStudents(req, res) {
    try {
      // Filtrar solo estudiantes, docentes y alfabetizadores
      const validatedStudents = await User.findByStatusAndRoles('validado', ['estudiante', 'docente', 'alfabetizador']);

      res.json({
        status: 'SUCCESS',
        data: validatedStudents
      });
    } catch (error) {
      console.error('Error obteniendo estudiantes validados:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Obtener estudiantes rechazados
  static async getRejectedStudents(req, res) {
    try {
      // Filtrar solo estudiantes, docentes y alfabetizadores
      const rejectedStudents = await User.findByStatusAndRoles('rechazado', ['estudiante', 'docente', 'alfabetizador']);

      res.json({
        status: 'SUCCESS',
        data: rejectedStudents
      });
    } catch (error) {
      console.error('Error obteniendo estudiantes rechazados:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Obtener estudiantes suspendidos
  static async getSuspendedStudents(req, res) {
    try {
      // Filtrar solo estudiantes, docentes y alfabetizadores suspendidos
      const suspendedStudents = await User.findByStatusAndRoles('suspendido', ['estudiante', 'docente', 'alfabetizador']);

      res.json({
        status: 'SUCCESS',
        data: suspendedStudents
      });
    } catch (error) {
      console.error('Error obteniendo estudiantes suspendidos:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Obtener TODOS los usuarios (excepto admin y usuarios de prueba QR)
  static async getAllUsers(req, res) {
    try {
      console.log('📊 Secretary: Obteniendo todos los usuarios');
      
      // Obtener todos los usuarios excepto admin y QR de prueba
      const users = await database.query(
        `SELECT 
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
                u.motivo_rechazo, 
                u.motivo_suspension
         FROM usuarios u
         LEFT JOIN estudiantes e ON u.id = e.usuario_id
         WHERE u.rol != 'admin' 
           AND u.email NOT LIKE '%@qr-prueba.test'
         ORDER BY 
           CASE u.estado
             WHEN 'pendiente' THEN 1
             WHEN 'validado' THEN 2
             WHEN 'suspendido' THEN 3
             WHEN 'rechazado' THEN 4
           END,
           e.estrato ASC, 
           u.fecha_registro ASC`
      );

      console.log(`✅ Secretary: ${users.length} usuarios encontrados`);
      if (users.length > 0) {
        console.log('📋 Primer usuario (muestra):', JSON.stringify(users[0], null, 2));
      }

      res.json({
        status: 'SUCCESS',
        data: users
      });
    } catch (error) {
      console.error('❌ Error obteniendo todos los usuarios:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Validar usuario (estudiante, docente o alfabetizador)
  static async validateStudent(req, res) {
    try {
      console.log('🔍 Iniciando validación de estudiante');
      console.log('📋 Params:', req.params);
      console.log('📋 Body:', req.body);
      console.log('👤 Usuario que ejecuta:', req.user);
      
      const { studentId } = req.params;
      const { accion, observaciones } = req.body; // 'validar' o 'rechazar'

      console.log(`🎯 Validando usuario ID: ${studentId}, Acción: ${accion}`);

      // Buscar directamente en la tabla usuarios
      const user = await User.findById(studentId);
      console.log('👤 Usuario encontrado:', user);
      
      if (!user) {
        console.log('❌ Usuario no encontrado');
        return res.status(404).json({
          status: 'ERROR',
          message: 'Usuario no encontrado'
        });
      }

      // Permitir validar usuarios que no estén ya validados
      // Esto incluye: pendiente, rechazado, suspendido
      if (accion === 'validar' && user.estado === 'validado') {
        console.log(`❌ No se puede validar usuario que ya está validado`);
        return res.status(400).json({
          status: 'ERROR',
          message: 'El usuario ya está validado'
        });
      }
      
      // Permitir rechazar usuarios pendientes o validados
      if (accion === 'rechazar' && !['pendiente', 'validado'].includes(user.estado)) {
        console.log(`❌ No se puede rechazar usuario con estado: ${user.estado}`);
        return res.status(400).json({
          status: 'ERROR', 
          message: 'Solo se pueden rechazar usuarios pendientes o validados'
        });
      }

      // Guardar el estado original antes de cambiarlo
      const estadoOriginal = user.estado;
      const newStatus = accion === 'validar' ? 'validado' : 'rechazado';
      console.log(`🔄 Cambiando estado de '${estadoOriginal}' a '${newStatus}'`);
      
      // Actualizar estado y motivo de rechazo si aplica
      try {
        if (accion === 'rechazar') {
          console.log('📝 Actualizando estado con motivo de rechazo');
          await User.updateStatusWithReason(studentId, newStatus, observaciones || 'Rechazado por secretaría');
        } else {
          console.log('📝 Actualizando estado sin motivo');
          await User.updateStatus(studentId, newStatus);
        }
        console.log('✅ Estado actualizado correctamente en base de datos');
      } catch (updateError) {
        console.error('💥 Error actualizando estado:', updateError);
        throw new Error(`Error actualizando estado del usuario: ${updateError.message}`);
      }

      // Si se valida un estudiante, generar código QR automáticamente
      if (accion === 'validar' && user.rol === 'estudiante') {
        try {
          console.log('📱 Iniciando generación de código QR para estudiante validado');
          // Buscar el estudiante en la tabla estudiantes
          const studentData = await Student.findByUserId(studentId);
          if (studentData) {
            console.log('📱 Estudiante encontrado para QR:', studentData.nombre, studentData.apellidos);
            // Generar código QR único si no existe
            let codigoQR = studentData.codigo_qr;
            if (!codigoQR) {
              codigoQR = `QR_EST_${studentData.id}_${Date.now()}_${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
              console.log('📱 Generando nuevo código QR:', codigoQR);
              await database.query(
                'UPDATE estudiantes SET codigo_qr = ? WHERE id = ?',
                [codigoQR, studentData.id]
              );
              console.log('📱 Código QR guardado en base de datos');
            } else {
              console.log('📱 Estudiante ya tiene código QR:', codigoQR);
            }

            console.log(`✅ Código QR procesado para ${studentData.nombre} ${studentData.apellidos}: ${codigoQR}`);
          } else {
            console.log('⚠️ No se encontró registro de estudiante para generar QR');
          }
        } catch (qrError) {
          console.error('❌ Error generando código QR automático:', qrError);
          console.error('❌ Stack trace QR:', qrError.stack);
          // No fallar la validación por error en QR
        }
      }

      // Registrar en auditoría
      try {
        let userName = user.email;
        if (user.rol === 'estudiante') {
          try {
            console.log('📝 Obteniendo información del estudiante para auditoría');
            const studentInfo = await Student.findByUserId(studentId);
            if (studentInfo) {
              userName = `${studentInfo.nombre} ${studentInfo.apellidos}`;
              console.log(`📝 Nombre del estudiante para auditoría: ${userName}`);
            }
          } catch (e) {
            console.warn('No se pudo obtener información del estudiante para auditoría:', e);
          }
        }
        
        console.log('📝 Insertando registro de auditoría');
        const auditAction = accion === 'validar' ? 
          (estadoOriginal === 'rechazado' ? 'RE-VALIDAR' : 'VALIDAR') : 'RECHAZAR';
        const auditDescription = `${auditAction} usuario: ${userName}${estadoOriginal === 'rechazado' && accion === 'validar' ? ' (re-validación desde estado rechazado)' : ''}`;
        
        await database.query(
          `INSERT INTO auditoria (usuario_id, tabla_afectada, accion, registro_id, descripcion)
           VALUES (?, 'usuarios', 'UPDATE', ?, ?)`,
          [req.user.id, studentId, auditDescription]
        );
        console.log('✅ Auditoría registrada correctamente');
      } catch (auditError) {
        console.error('❌ Error registrando auditoría:', auditError);
        console.error('❌ Stack trace auditoría:', auditError.stack);
        // No fallar por error de auditoría, solo registrar el error
      }

      // ✅ NUEVO: Enviar notificación por email al estudiante y acudiente
      if (user.rol === 'estudiante') {
        try {
          console.log('📧 Iniciando envío de notificación por email');
          
          // Obtener información completa del estudiante
          const studentData = await Student.findByUserId(studentId);
          
          if (studentData) {
            // Obtener información del acudiente
            const acudientes = await database.query(
              'SELECT * FROM acudientes WHERE estudiante_id = ? LIMIT 1',
              [studentData.id]
            );
            const acudiente = acudientes && acudientes.length > 0 ? acudientes[0] : null;

            // Agregar email del usuario a studentData
            studentData.email = user.email;
            studentData.matricula = user.matricula;

            if (accion === 'validar') {
              console.log('📧 Enviando email de validación...');
              await emailService.sendEstudianteValidadoEmail(studentData, acudiente);
              console.log('✅ Email de validación enviado');
            } else if (accion === 'rechazar') {
              console.log('📧 Enviando email de rechazo...');
              await emailService.sendEstudianteRechazadoEmail(
                studentData, 
                acudiente, 
                observaciones || 'No se especificó un motivo'
              );
              console.log('✅ Email de rechazo enviado');
            }
          }
        } catch (emailError) {
          console.error('⚠️ Error enviando email (no afecta la operación):', emailError);
          // No fallar la operación si el email falla
        }
      }

      console.log('🎉 Enviando respuesta exitosa');
      const successMessage = accion === 'validar' ? 
        (estadoOriginal === 'rechazado' ? 'Usuario re-validado exitosamente' : 'Usuario validado exitosamente') :
        'Usuario rechazado exitosamente';
        
      res.json({
        status: 'SUCCESS',
        message: successMessage,
        qr_generado: accion === 'validar' ? true : false
      });
    } catch (error) {
      console.error('💥 Error validando estudiante:', error);
      console.error('💥 Stack trace completo:', error.stack);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        details: error.message
      });
    }
  }

  // Obtener estudiante por ID con toda su información
  static async getStudentById(req, res) {
    try {
      const { studentId } = req.params;
      console.log('🔍 Secretaria obteniendo estudiante por ID:', studentId);

      // Obtener datos del usuario
      const [users] = await database.query(
        'SELECT * FROM usuarios WHERE id = ?',
        [studentId]
      );

      if (!users || users.length === 0) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Usuario no encontrado'
        });
      }

      const user = users[0];
      console.log('👤 Usuario encontrado:', user.email, 'Rol:', user.rol);

      // Verificar que sea un rol permitido para secretaria
      if (!['estudiante', 'docente', 'alfabetizador'].includes(user.rol)) {
        return res.status(403).json({
          status: 'ERROR',
          message: 'No tienes permisos para ver este tipo de usuario'
        });
      }

      // Si es estudiante, obtener información adicional
      if (user.rol === 'estudiante') {
        const [estudiantes] = await database.query(
          'SELECT * FROM estudiantes WHERE usuario_id = ?',
          [studentId]
        );

        if (estudiantes && estudiantes.length > 0) {
          const estudiante = estudiantes[0];
          console.log('📚 Estudiante encontrado, ID estudiante:', estudiante.id);
          
          // Obtener información del acudiente si existe
          let acudiente = null;
          if (estudiante.acudiente_id) {
            console.log('👨‍👩‍👧 Buscando acudiente con ID:', estudiante.acudiente_id);
            const [acudientes] = await database.query(
              'SELECT * FROM acudientes WHERE id = ?',
              [estudiante.acudiente_id]
            );
            if (acudientes && acudientes.length > 0) {
              acudiente = acudientes[0];
              console.log('✅ Acudiente encontrado:', acudiente.nombre, acudiente.apellidos);
            } else {
              console.log('⚠️ No se encontró acudiente');
            }
          } else {
            console.log('ℹ️ Estudiante sin acudiente_id');
          }

          // Combinar toda la información - IMPORTANTE: usar spread operator correctamente
          const userData = {
            // Primero los datos del usuario (contiene el id correcto)
            id: user.id,
            email: user.email,
            matricula: user.matricula,
            rol: user.rol,
            estado: user.estado,
            fecha_registro: user.fecha_registro,
            // Luego los datos del estudiante (sin sobrescribir id)
            nombre: estudiante.nombre,
            apellidos: estudiante.apellidos,
            telefono: estudiante.telefono,
            fecha_nacimiento: estudiante.fecha_nacimiento,
            grado: estudiante.grado,
            jornada: estudiante.jornada,
            estrato: estudiante.estrato,
            codigo_qr: estudiante.codigo_qr,
            // IDs específicos para referencia
            usuario_id: user.id,
            estudiante_id: estudiante.id,
            acudiente_id: estudiante.acudiente_id,
            // Datos del acudiente
            acudiente: acudiente,
            acudiente_nombre: acudiente?.nombre || '',
            acudiente_apellidos: acudiente?.apellidos || '',
            acudiente_cedula: acudiente?.cedula || '',
            acudiente_telefono: acudiente?.telefono || '',
            acudiente_email: acudiente?.email || ''
          };

          console.log('📦 userData construida:', {
            id: userData.id,
            usuario_id: userData.usuario_id,
            estudiante_id: userData.estudiante_id,
            nombre: userData.nombre,
            email: userData.email,
            matricula: userData.matricula,
            rol: userData.rol,
            grado: userData.grado,
            telefono: userData.telefono,
            acudiente_nombre: userData.acudiente_nombre
          });

          return res.json({
            status: 'SUCCESS',
            data: userData
          });
        } else {
          console.log('⚠️ Usuario es estudiante pero no tiene registro en tabla estudiantes');
        }
      }

      // Si no es estudiante o no tiene registro de estudiante, devolver solo datos de usuario
      console.log('ℹ️ Devolviendo solo datos de usuario (no es estudiante o no tiene registro)');
      res.json({
        status: 'SUCCESS',
        data: user
      });

    } catch (error) {
      console.error('❌ Error obteniendo estudiante por ID:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Actualizar información de estudiante
  static async updateStudent(req, res) {
    try {
      const { studentId } = req.params;
      const updateData = req.body;

      // Buscar el usuario en la tabla usuarios
      const user = await User.findById(studentId);
      if (!user) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Usuario no encontrado'
        });
      }

      // Verificar que solo se permitan roles específicos
      if (!['estudiante', 'docente', 'alfabetizador'].includes(user.rol)) {
        return res.status(403).json({
          status: 'ERROR',
          message: 'No tienes permisos para editar este tipo de usuario'
        });
      }

      // Separar campos de usuarios y estudiantes
      const userFields = {};
      const studentFields = {};

      // Campos que van en la tabla usuarios
      const userAllowedFields = ['email', 'matricula', 'rol'];
      // Campos que van en la tabla estudiantes
      const studentAllowedFields = ['nombre', 'apellidos', 'telefono', 'grado', 'jornada', 'estrato'];

      for (const [key, value] of Object.entries(updateData)) {
        if (userAllowedFields.includes(key) && value !== undefined) {
          userFields[key] = value;
        } else if (studentAllowedFields.includes(key) && value !== undefined) {
          studentFields[key] = value;
        }
      }

      // Actualizar tabla usuarios si hay campos
      if (Object.keys(userFields).length > 0) {
        const userUpdateFields = [];
        const userUpdateValues = [];

        for (const [key, value] of Object.entries(userFields)) {
          userUpdateFields.push(`${key} = ?`);
          userUpdateValues.push(value);
        }

        if (userUpdateFields.length > 0) {
          userUpdateValues.push(studentId);
          await database.query(
            `UPDATE usuarios SET ${userUpdateFields.join(', ')} WHERE id = ?`,
            userUpdateValues
          );
        }
      }

      // Actualizar tabla estudiantes si hay campos y si el usuario es estudiante
      if (Object.keys(studentFields).length > 0) {
        if (user.rol === 'estudiante') {
          // Buscar el estudiante
          const student = await Student.findByUserId(studentId);
          if (student) {
            const studentUpdateFields = [];
            const studentUpdateValues = [];

            for (const [key, value] of Object.entries(studentFields)) {
              studentUpdateFields.push(`${key} = ?`);
              if (key === 'jornada') {
                studentUpdateValues.push(normalizeJornada(value));
              } else {
                studentUpdateValues.push(value);
              }
            }

            if (studentUpdateFields.length > 0) {
              studentUpdateValues.push(student.id);
              await database.query(
                `UPDATE estudiantes SET ${studentUpdateFields.join(', ')} WHERE id = ?`,
                studentUpdateValues
              );
            }
          }
        } else {
          // Para docentes y alfabetizadores, solo actualizamos nombre y apellidos en una tabla específica si existe
          // Por ahora, solo guardamos estos campos si son enviados, pero no necesariamente los almacenamos
          console.log(`Intentando actualizar ${user.rol} con campos de estudiante:`, studentFields);
        }
      }

      // Obtener datos actualizados
      const updatedUser = await User.findById(studentId);
      let updatedData = { ...updatedUser };
      
      if (user.rol === 'estudiante') {
        const student = await Student.findByUserId(studentId);
        if (student) {
          updatedData = { ...updatedData, ...student };
        }
      }

      // Obtener nombre para auditoría
      let userName = updatedUser.email;
      if (user.rol === 'estudiante') {
        const student = await Student.findByUserId(studentId);
        if (student) {
          userName = `${student.nombre} ${student.apellidos}`;
        }
      }

      // Registrar en auditoría
      await database.query(
        `INSERT INTO auditoria (usuario_id, tabla_afectada, accion, registro_id, descripcion)
         VALUES (?, 'usuarios', 'UPDATE', ?, ?)`,
        [req.user.id, studentId, `Actualización de datos: ${userName}`]
      );

      res.json({
        status: 'SUCCESS',
        message: 'Información del usuario actualizada exitosamente',
        data: updatedData
      });
    } catch (error) {
      console.error('Error actualizando usuario:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Suspender usuario (estudiante, docente o alfabetizador)
  static async suspendStudent(req, res) {
    try {
      const { studentId } = req.params;
      const { motivo } = req.body;

      // Buscar directamente en la tabla usuarios
      const user = await User.findById(studentId);
      if (!user) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Usuario no encontrado'
        });
      }

      // Actualizar estado con motivo de suspensión
      await database.query(
        'UPDATE usuarios SET estado = ?, motivo_suspension = ? WHERE id = ?',
        ['suspendido', motivo || 'Suspendido por secretaría', studentId]
      );

      // Obtener nombre para auditoría
      let userName = user.email;
      if (user.rol === 'estudiante') {
        const student = await Student.findByUserId(studentId);
        if (student) {
          userName = `${student.nombre} ${student.apellidos}`;
        }
      }

      // Registrar en auditoría
      await database.query(
        `INSERT INTO auditoria (usuario_id, tabla_afectada, accion, registro_id, descripcion)
         VALUES (?, 'usuarios', 'UPDATE', ?, ?)`,
        [req.user.id, studentId, `SUSPENSIÓN: ${userName}. Motivo: ${motivo}`]
      );

      res.json({
        status: 'SUCCESS',
        message: 'Estudiante suspendido exitosamente'
      });
    } catch (error) {
      console.error('Error suspendiendo estudiante:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Reiniciar contraseña del estudiante al número de matrícula
  static async resetStudentPassword(req, res) {
    try {
      const { studentId } = req.params;

      const student = await Student.findById(studentId);
      if (!student) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Estudiante no encontrado'
        });
      }

      // Obtener información del usuario
      const user = await User.findById(student.usuario_id);
      if (!user || !user.matricula) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'No se puede reiniciar la contraseña: matrícula no encontrada'
        });
      }

      // Reiniciar contraseña al número de matrícula
      await User.updatePassword(student.usuario_id, user.matricula);

      // Registrar en auditoría
      await database.query(
        `INSERT INTO auditoria (usuario_id, tabla_afectada, accion, registro_id, descripcion)
         VALUES (?, 'usuarios', 'UPDATE', ?, ?)`,
        [req.user.id, student.usuario_id, `Reinicio de contraseña: ${student.nombre} ${student.apellidos}`]
      );

      res.json({
        status: 'SUCCESS',
        message: 'Contraseña reiniciada al número de matrícula'
      });
    } catch (error) {
      console.error('Error reiniciando contraseña:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // ========== GESTIÓN DE JUSTIFICACIONES ==========

  // Obtener justificaciones pendientes
  static async getPendingJustifications(req, res) {
    try {
      const justifications = await Justification.findPending();

      res.json({
        status: 'SUCCESS',
        data: justifications
      });
    } catch (error) {
      console.error('Error obteniendo justificaciones pendientes:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Revisar justificación (aprobar/rechazar)
  static async reviewJustification(req, res) {
    try {
      const { justificationId } = req.params;
      const { accion, comentario } = req.body; // 'aprobar' o 'rechazar'

      const justification = await Justification.findById(justificationId);
      if (!justification) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Justificación no encontrada'
        });
      }

      if (justification.estado !== 'pendiente') {
        return res.status(400).json({
          status: 'ERROR',
          message: 'Solo se pueden revisar justificaciones pendientes'
        });
      }

      const newStatus = accion === 'aprobar' ? 'aprobada' : 'rechazada';
      const updatedJustification = await Justification.review(
        justificationId,
        newStatus,
        req.user.id,
        comentario
      );

      // Registrar en auditoría
      await database.query(
        `INSERT INTO auditoria (usuario_id, tabla_afectada, accion, registro_id, descripcion)
         VALUES (?, 'justificaciones', 'UPDATE', ?, ?)`,
        [req.user.id, justificationId, `${accion.toUpperCase()} justificación de ${justification.nombre} ${justification.apellidos}`]
      );

      res.json({
        status: 'SUCCESS',
        message: `Justificación ${accion === 'aprobar' ? 'aprobada' : 'rechazada'} exitosamente`,
        data: updatedJustification
      });
    } catch (error) {
      console.error('Error revisando justificación:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Obtener justificaciones aprobadas
  static async getApprovedJustifications(req, res) {
    try {
      const justifications = await Justification.findByStatus('aprobada');

      res.json({
        status: 'SUCCESS',
        data: justifications
      });
    } catch (error) {
      console.error('Error obteniendo justificaciones aprobadas:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Obtener justificaciones rechazadas
  static async getRejectedJustifications(req, res) {
    try {
      const justifications = await Justification.findByStatus('rechazada');

      res.json({
        status: 'SUCCESS',
        data: justifications
      });
    } catch (error) {
      console.error('Error obteniendo justificaciones rechazadas:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // ========== CONTROL DE HORAS ALFABETIZADORES ==========

  // Obtener sesiones de trabajo de alfabetizadores
  static async getAlphabetizersWorkTime(req, res) {
    try {
      const { fecha } = req.query;
      const searchDate = fecha || getColombiaDate();

      const sessions = await database.query(
        `SELECT s.*, u.email, u.matricula,
                CASE 
                  WHEN s.hora_fin IS NULL THEN 'ACTIVO'
                  ELSE 'FINALIZADO'
                END as estado_sesion
         FROM sesiones_trabajo s
         JOIN usuarios u ON s.usuario_id = u.id
         WHERE u.rol = 'alfabetizador' AND s.fecha = ?
         ORDER BY s.hora_inicio DESC`,
        [searchDate]
      );

      res.json({
        status: 'SUCCESS',
        data: sessions
      });
    } catch (error) {
      console.error('Error obteniendo sesiones de trabajo:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Obtener resumen de horas por alfabetizador
  static async getAlphabetizersHoursSummary(req, res) {
    try {
      const { mes, año } = req.query;
      const currentDate = new Date();
      const targetMonth = mes || (currentDate.getMonth() + 1);
      const targetYear = año || currentDate.getFullYear();

      const summary = await database.query(
        `SELECT u.email, u.matricula,
                COUNT(*) as total_sesiones,
                SUM(s.total_horas) as total_horas_trabajadas,
                AVG(s.total_horas) as promedio_horas_por_sesion
         FROM sesiones_trabajo s
         JOIN usuarios u ON s.usuario_id = u.id
         WHERE u.rol = 'alfabetizador' 
               AND MONTH(s.fecha) = ? 
               AND YEAR(s.fecha) = ?
               AND s.hora_fin IS NOT NULL
         GROUP BY u.id
         ORDER BY total_horas_trabajadas DESC`,
        [targetMonth, targetYear]
      );

      res.json({
        status: 'SUCCESS',
        data: summary
      });
    } catch (error) {
      console.error('Error obteniendo resumen de horas:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // ========== MENSAJERÍA ==========

  // Enviar mensaje a estudiante
  static async sendMessageToStudent(req, res) {
    try {
      const { studentId } = req.params;
      const { asunto, mensaje } = req.body;

      const student = await Student.findById(studentId);
      if (!student) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Estudiante no encontrado'
        });
      }

      const result = await database.query(
        `INSERT INTO mensajes (emisor_id, receptor_id, asunto, mensaje)
         VALUES (?, ?, ?, ?)`,
        [req.user.id, student.usuario_id, asunto, mensaje]
      );

      res.status(201).json({
        status: 'SUCCESS',
        message: 'Mensaje enviado exitosamente',
        data: {
          id: result.insertId,
          destinatario: `${student.nombre} ${student.apellidos}`,
          asunto,
          mensaje
        }
      });
    } catch (error) {
      console.error('Error enviando mensaje:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Enviar notificación al acudiente (simulado - en producción sería SMS/Email)
  static async notifyParent(req, res) {
    try {
      const { studentId } = req.params;
      const { mensaje } = req.body;

      const student = await Student.findById(studentId);
      if (!student) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Estudiante no encontrado'
        });
      }

      // Registrar la notificación en auditoría
      await database.query(
        `INSERT INTO auditoria (usuario_id, tabla_afectada, accion, registro_id, descripcion)
         VALUES (?, 'acudientes', 'NOTIFY', ?, ?)`,
        [req.user.id, student.id, `Notificación enviada al acudiente: ${student.acudiente_nombre}. Mensaje: ${mensaje}`]
      );

      res.json({
        status: 'SUCCESS',
        message: 'Notificación enviada al acudiente',
        data: {
          estudiante: `${student.nombre} ${student.apellidos}`,
          acudiente: student.acudiente_nombre,
          telefono: student.acudiente_telefono,
          mensaje
        }
      });
    } catch (error) {
      console.error('Error enviando notificación:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // ========== ESTUDIANTES CON EXCESO DE FALTAS ==========

  // Obtener estudiantes con más de 4 faltas consecutivas
  static async getStudentsWithExcessiveAbsences(req, res) {
    try {
      const students = await Student.findWithExcessiveAbsences(4);

      res.json({
        status: 'SUCCESS',
        data: students,
        message: `${students.length} estudiantes con 4 o más faltas consecutivas`
      });
    } catch (error) {
      console.error('Error obteniendo estudiantes con exceso de faltas:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Eliminar estudiante del restaurante por exceso de faltas
  static async removeStudentForAbsences(req, res) {
    try {
      const { studentId } = req.params;
      const { motivo } = req.body;

      const student = await Student.findById(studentId);
      if (!student) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Estudiante no encontrado'
        });
      }

      // Cambiar estado a suspendido en lugar de eliminar
      await User.updateStatus(student.usuario_id, 'suspendido');

      // Registrar en auditoría
      await database.query(
        `INSERT INTO auditoria (usuario_id, tabla_afectada, accion, registro_id, descripcion)
         VALUES (?, 'usuarios', 'SUSPEND', ?, ?)`,
        [req.user.id, student.usuario_id, `ELIMINACIÓN POR FALTAS: ${student.nombre} ${student.apellidos}. ${motivo}`]
      );

      res.json({
        status: 'SUCCESS',
        message: 'Estudiante eliminado del restaurante por exceso de faltas'
      });
    } catch (error) {
      console.error('Error eliminando estudiante:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // ========== MÉTODOS ADICIONALES PARA ALFABETIZADORES ==========

  // Obtener horas trabajadas por alfabetizadores (Optimizado y alineado con BD v2)
  static async getHorasAlfabetizadores(req, res) {
    try {
      const query = `
        SELECT 
          u.id,
          u.email,
          u.fecha_registro,
          u.ultimo_login,
          -- Horas esta semana (lunes a domingo)
          COALESCE(
            (SELECT SUM(TIMESTAMPDIFF(MINUTE, hora_inicio, hora_fin))
             FROM sesiones_trabajo st
             WHERE st.usuario_id = u.id 
             AND st.hora_fin IS NOT NULL
             AND YEARWEEK(st.fecha, 1) = YEARWEEK(CURDATE(), 1)
            ), 0
          ) as horas_semana_minutos,
          -- Horas este mes
          COALESCE(
            (SELECT SUM(TIMESTAMPDIFF(MINUTE, hora_inicio, hora_fin))
             FROM sesiones_trabajo st
             WHERE st.usuario_id = u.id 
             AND st.hora_fin IS NOT NULL
             AND YEAR(st.fecha) = YEAR(CURDATE())
             AND MONTH(st.fecha) = MONTH(CURDATE())
            ), 0
          ) as horas_mes_minutos,
          -- Estado activo (si se logueó en los últimos 7 días)
          CASE 
            WHEN u.ultimo_login >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN true
            ELSE false
          END as activo
        FROM usuarios u
        WHERE u.rol = 'alfabetizador'
        ORDER BY u.email ASC
      `;

      const results = await database.query(query);

      // Formatear resultados (retrocompatible con el frontend)
      const alfabetizadores = results.map(alfab => {
        const nombreDisplay = alfab.email.split('@')[0];
        return {
          id: alfab.id,
          nombre: nombreDisplay, // Nombre unificado desde el email
          email: alfab.email,
          horasSemana: Math.round(alfab.horas_semana_minutos || 0),
          horasMes: Math.round(alfab.horas_mes_minutos || 0),
          horasPromedio: Math.round((alfab.horas_mes_minutos || 0) / 30),
          ultimoAcceso: alfab.ultimo_login,
          activo: alfab.activo === 1 || alfab.activo === true,
          fechaRegistro: alfab.fecha_registro
        };
      });

      res.json({
        status: 'SUCCESS',
        data: alfabetizadores
      });
    } catch (error) {
      console.error('Error obteniendo horas de alfabetizadores:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Obtener sesiones detalladas de trabajo de alfabetizadores
  // ========== GESTIÓN UNIFICADA DE ALFABETIZADORES ==========

  // Obtener lista completa de alfabetizadores con sus sesiones de trabajo
  static async getAlfabetizadoresCompleto(req, res) {
    try {
      console.log('🔍 Obteniendo lista completa de alfabetizadores...');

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
      console.log('✅ Alfabetizadores obtenidos:', alfabetizadores.length);

      // Formatear los datos
      const alfabetizadoresFormateados = alfabetizadores.map(alfa => ({
        ...alfa,
        total_horas_trabajadas: Math.round(alfa.total_minutos_trabajados / 60 * 100) / 100,
        nombre_display: alfa.email.split('@')[0], // Usar parte del email como nombre de display
        estado_sesion: alfa.sesiones_activas > 0 ? 'ACTIVO' : 'INACTIVO'
      }));

      res.json({
        status: 'SUCCESS',
        data: {
          total: alfabetizadoresFormateados.length,
          alfabetizadores: alfabetizadoresFormateados
        }
      });

    } catch (error) {
      console.error('❌ Error obteniendo alfabetizadores:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        details: error.message
      });
    }
  }

  // Obtener estadísticas generales de alfabetizadores
  static async getEstadisticasAlfabetizadores(req, res) {
    try {
      const queries = {
        totalAlfabetizadores: `
          SELECT COUNT(*) as total 
          FROM usuarios 
          WHERE rol = 'alfabetizador'
        `,
        alfabetizadoresActivos: `
          SELECT COUNT(*) as total 
          FROM usuarios 
          WHERE rol = 'alfabetizador' 
          AND ultimo_login >= DATE_SUB(NOW(), INTERVAL 7 DAY)
        `,
        sesionesHoy: `
          SELECT COUNT(*) as total 
          FROM sesiones_trabajo st
          INNER JOIN usuarios u ON st.usuario_id = u.id
          WHERE u.rol = 'alfabetizador'
          AND st.fecha = CURDATE()
        `,
        horasTotalesMes: `
          SELECT COALESCE(SUM(TIMESTAMPDIFF(MINUTE, hora_inicio, hora_fin)), 0) as total
          FROM sesiones_trabajo st
          INNER JOIN usuarios u ON st.usuario_id = u.id
          WHERE u.rol = 'alfabetizador'
          AND st.hora_fin IS NOT NULL
          AND YEAR(st.fecha) = YEAR(CURDATE())
          AND MONTH(st.fecha) = MONTH(CURDATE())
        `
      };

      const [totalAlfab] = await database.query(queries.totalAlfabetizadores);
      const [activosAlfab] = await database.query(queries.alfabetizadoresActivos);
      const [sesionesHoy] = await database.query(queries.sesionesHoy);
      const [horasMes] = await database.query(queries.horasTotalesMes);

      const estadisticas = {
        totalAlfabetizadores: totalAlfab[0]?.total || 0,
        alfabetizadoresActivos: activosAlfab[0]?.total || 0,
        sesionesHoy: sesionesHoy[0]?.total || 0,
        horasTotalesMes: horasMes[0]?.total || 0,
        promedioHorasPorDia: Math.round((horasMes[0]?.total || 0) / 30),
        fechaConsulta: getColombiaDateTime()
      };

      res.json({
        status: 'SUCCESS',
        data: estadisticas
      });
    } catch (error) {
      console.error('Error obteniendo estadísticas de alfabetizadores:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // ========== GESTIÓN DE CÓDIGOS QR ==========

  // Obtener estudiantes para gestión de códigos QR
  static async getStudentsForQR(req, res) {
    try {
      console.log('🔍 Iniciando consulta de estudiantes para QR...');
      
      const query = `
        SELECT 
          e.id,
          e.usuario_id,
          e.nombre,
          e.apellidos,
          u.matricula,
          e.grado,
          e.jornada,
          e.codigo_qr,
          u.estado,
          u.email
        FROM estudiantes e
        INNER JOIN usuarios u ON e.usuario_id = u.id
        WHERE u.rol = 'estudiante'
        ORDER BY 
          CASE WHEN e.codigo_qr IS NULL THEN 0 ELSE 1 END,
          e.nombre ASC, e.apellidos ASC
      `;

      console.log('📝 Ejecutando query:', query);
      const estudiantes = await database.query(query);
      console.log('✅ Estudiantes obtenidos:', estudiantes ? estudiantes.length : 0);

      // Validar que la respuesta sea un array
      const estudiantesArray = Array.isArray(estudiantes) ? estudiantes : [];

      // Separar estudiantes con y sin código QR
      const conQR = estudiantesArray.filter(e => e.codigo_qr && e.codigo_qr.trim() !== '');
      const sinQR = estudiantesArray.filter(e => !e.codigo_qr || e.codigo_qr.trim() === '');

      console.log('📊 Estadísticas: Total:', estudiantesArray.length, 'Con QR:', conQR.length, 'Sin QR:', sinQR.length);

      res.json({
        status: 'SUCCESS',
        data: {
          total: estudiantesArray.length,
          conQR: conQR.length,
          sinQR: sinQR.length,
          estudiantes: estudiantesArray
        }
      });
    } catch (error) {
      console.error('❌ Error obteniendo estudiantes para QR:', error);
      console.error('Error stack:', error.stack);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        details: error.message
      });
    }
  }

  // Generar código QR para un estudiante
  static async generateStudentQR(req, res) {
    try {
      const { studentId } = req.params;

      if (!studentId) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'ID del estudiante es requerido'
        });
      }

      // Verificar que el estudiante existe
      const estudiantes = await database.query(
        `SELECT e.*, u.email
         FROM estudiantes e
         INNER JOIN usuarios u ON e.usuario_id = u.id
         WHERE e.usuario_id = ? AND u.rol = 'estudiante'`,
        [studentId]
      );

      if (!estudiantes || estudiantes.length === 0) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Estudiante no encontrado'
        });
      }

      const estudiante = estudiantes[0];

      // Generar código QR único (usando timestamp + ID + random)
      const timestamp = Date.now();
      const randomSuffix = Math.random().toString(36).substring(2, 8);
      const codigoQR = `QR_${studentId}_${timestamp}_${randomSuffix}`;

      // Actualizar el código QR en la base de datos
      await database.query(
        'UPDATE estudiantes SET codigo_qr = ? WHERE usuario_id = ?',
        [codigoQR, studentId]
      );

      res.json({
        status: 'SUCCESS',
        message: 'Código QR generado exitosamente',
        data: {
          estudiante: {
            ...estudiante,
            codigo_qr: codigoQR
          }
        }
      });

    } catch (error) {
      console.error('Error al generar código QR:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        error: error.message
      });
    }
  }

  // Obtener sesiones de trabajo detalladas de un alfabetizador específico
  static async getSesionesAlfabetizador(req, res) {
    try {
      const { alfabetizadorId } = req.params;
      console.log('🔍 Obteniendo sesiones del alfabetizador:', alfabetizadorId);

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
      console.log('✅ Sesiones obtenidas:', sesiones.length);

      res.json({
        status: 'SUCCESS',
        data: {
          total: sesiones.length,
          sesiones: sesiones
        }
      });

    } catch (error) {
      console.error('❌ Error obteniendo sesiones del alfabetizador:', error);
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
      console.log('📊 Exportando datos del alfabetizador:', alfabetizadorId);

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
      res.setHeader('Content-Disposition', `attachment; filename="alfabetizador_${alfabetizador[0].email}_${getColombiaDate()}.csv"`);
      res.send(csvContent);

    } catch (error) {
      console.error('❌ Error exportando datos del alfabetizador:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        details: error.message
      });
    }
  }

  // ========== BÚSQUEDA OPTIMIZADA CON PAGINACIÓN ==========
  
  /**
   * Búsqueda optimizada de usuarios con paginación
   * Soporta filtros múltiples y búsqueda en tiempo real
   * Compatible con secretaria y admin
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

      console.log('🔍 Búsqueda optimizada:', {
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
      let whereConditions = [`u.rol != 'admin'`, `u.email NOT LIKE '%@qr-prueba.test'`];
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

      // Query para contar total de resultados
      const countQuery = `
        SELECT COUNT(*) as total
        FROM usuarios u
        LEFT JOIN estudiantes e ON u.id = e.usuario_id
        WHERE ${whereClause}
      `;

      const [countResult] = await database.query(countQuery, params);
      const totalItems = countResult.total;
      const totalPages = Math.ceil(totalItems / limit);

      // Query para obtener datos paginados
      const dataQuery = `
        SELECT 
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
        FROM usuarios u
        LEFT JOIN estudiantes e ON u.id = e.usuario_id
        WHERE ${whereClause}
        ORDER BY 
          CASE u.estado
            WHEN 'pendiente' THEN 1
            WHEN 'validado' THEN 2
            WHEN 'suspendido' THEN 3
            WHEN 'rechazado' THEN 4
          END,
          e.estrato ASC, 
          u.fecha_registro ASC
        LIMIT ? OFFSET ?
      `;

      const dataParams = [...params, limit, offset];
      const users = await database.query(dataQuery, dataParams);

      console.log(`✅ Búsqueda completada: ${users.length} usuarios de ${totalItems} totales`);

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
      console.error('❌ Error en búsqueda optimizada:', error);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor',
        details: error.message
      });
    }
  }
}

module.exports = SecretaryController;
