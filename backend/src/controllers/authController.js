const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const database = require('../config/database');

class AuthController {
  // Login de usuario
  static async login(req, res) {
    try {
      const { email_or_matricula, password } = req.body;

      if (!email_or_matricula || !password) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'Email/matrícula y contraseña son requeridos'
        });
      }

      // Buscar usuario en una sola consulta por email o matrícula (Optimizado para base de datos v2)
      let user = null;
      try {
        const users = await database.query(
          'SELECT id, email, password, rol, estado, matricula FROM usuarios WHERE email = ? OR matricula = ?',
          [email_or_matricula, email_or_matricula]
        );
        user = users && users.length > 0 ? users[0] : null;
      } catch (dbError) {
        console.error('❌ Error de consulta en login:', dbError.message);
        return res.status(500).json({
          status: 'ERROR',
          message: 'Error de conexión a la base de datos'
        });
      }

      if (!user) {
        return res.status(401).json({
          status: 'ERROR',
          message: 'Credenciales inválidas'
        });
      }

      // Verificar si el usuario está validado o activo
      if (user.estado !== 'activo' && user.estado !== 'validado') {
        return res.status(401).json({
          status: 'ERROR',
          message: 'Tu cuenta está pendiente de activación por secretaría'
        });
      }

      // Verificar contraseña con bcrypt
      let isValidPassword = false;
      try {
        isValidPassword = await bcrypt.compare(password, user.password);
      } catch (bcryptError) {
        console.error('❌ Error en verificación de contraseña:', bcryptError.message);
        return res.status(500).json({
          status: 'ERROR',
          message: 'Error al verificar credenciales'
        });
      }
      
      if (!isValidPassword) {
        return res.status(401).json({
          status: 'ERROR',
          message: 'Credenciales inválidas'
        });
      }

      // Generar token JWT
      let token;
      try {
        token = jwt.sign(
          { 
            userId: user.id, 
            email: user.email, 
            rol: user.rol 
          },
          process.env.JWT_SECRET || 'tu-clave-secreta-muy-segura',
          { expiresIn: '24h' }
        );
      } catch (jwtError) {
        console.error('❌ Error generando token JWT:', jwtError.message);
        return res.status(500).json({
          status: 'ERROR',
          message: 'Error al generar token de sesión'
        });
      }

      // Obtener información adicional si es estudiante (Mitigación BD v2 sin columna matricula en estudiantes)
      let additionalInfo = {};
      if (user.rol === 'estudiante') {
        try {
          const students = await database.query(
            'SELECT nombre, apellidos FROM estudiantes WHERE usuario_id = ?',
            [user.id]
          );
          if (students && students.length > 0) {
            additionalInfo = {
              matricula: user.matricula, // Suministrado desde usuarios para retrocompatibilidad 100%
              nombre: students[0].nombre,
              apellidos: students[0].apellidos
            };
          }
        } catch (studentError) {
          console.error('⚠️ Error obteniendo información del estudiante:', studentError.message);
        }
      }

      // Si es alfabetizador, gestionar sesión de trabajo de forma automática
      if (user.rol === 'alfabetizador') {
        try {
          // Verificar si ya tiene una sesión activa (sin hora_fin)
          const sesionesActivas = await database.query(
            'SELECT id FROM sesiones_trabajo WHERE usuario_id = ? AND hora_fin IS NULL',
            [user.id]
          );

          if (!sesionesActivas || sesionesActivas.length === 0) {
            // No tiene sesión activa, crear una nueva (hora_inicio se gestiona por default en BD)
            await database.query(
              `INSERT INTO sesiones_trabajo (usuario_id, fecha, tipo_sesion) 
               VALUES (?, CURDATE(), 'alfabetizacion')`,
              [user.id]
            );
            console.log(`✅ Sesión de trabajo iniciada automáticamente para alfabetizador ID: ${user.id}`);
          }
        } catch (sesionError) {
          console.error('⚠️ Error gestionando sesión de alfabetizador:', sesionError.message);
        }
      }

      console.log(`👤 Sesión iniciada: ${user.email} (Rol: ${user.rol})`);

      res.json({
        status: 'SUCCESS',
        message: 'Login exitoso',
        data: {
          token: token,
          user: {
            id: user.id,
            email: user.email,
            rol: user.rol,
            ...additionalInfo
          }
        }
      });

    } catch (error) {
      console.error('❌ Error crítico en login:', error.message);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Registro de estudiante
  static async register(req, res) {
    try {
      const { 
        email, 
        matricula, 
        password,
        nombre, 
        apellidos, 
        fecha_nacimiento,
        telefono,
        grado,
        jornada,
        estrato,
        acudiente_nombre,
        acudiente_apellidos,
        acudiente_cedula,
        acudiente_telefono,
        acudiente_email,
        grupo_etnico,
        es_desplazado
      } = req.body;

      // Validaciones básicas de campos obligatorios
      if (!email || !matricula || !password || !nombre || !apellidos) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'Campos obligatorios faltantes (email, matrícula, contraseña, nombre, apellidos)'
        });
      }

      // Validar límite de cupos del restaurante escolar
      try {
        const InstitucionConfig = require('../models/InstitucionConfig');
        const configuracion = await InstitucionConfig.obtenerConfiguracion();
        const limiteMaximo = configuracion.limite_cupos_restaurante || 270;
        const conteoActual = await InstitucionConfig.obtenerConteoEstudiantes();
        
        if (conteoActual >= limiteMaximo) {
          return res.status(400).json({
            status: 'ERROR',
            message: 'Los cupos del restaurante escolar están completos. No es posible realizar nuevos registros.'
          });
        }
      } catch (cuposError) {
        console.error('⚠️ Error verificando límite de cupos:', cuposError.message);
      }

      // Verificar si el email o la matrícula ya están registrados
      const existingUsers = await database.query(
        'SELECT id FROM usuarios WHERE email = ? OR matricula = ?',
        [email, matricula]
      );

      if (existingUsers && existingUsers.length > 0) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'El email o la matrícula ya se encuentran registrados'
        });
      }

      // Hashear la contraseña con bcrypt (10 rondas de costo)
      const hashedPassword = await bcrypt.hash(password, 10);

      // Crear el registro de usuario central
      const userResult = await database.query(
        'INSERT INTO usuarios (email, matricula, password, rol, estado) VALUES (?, ?, ?, ?, ?)',
        [email, matricula, hashedPassword, 'estudiante', 'pendiente']
      );

      const userId = userResult.insertId;

      // Generar código de barras único para el QR
      const codigoQR = `QR_EST_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

      // Calcular prioridad basada en la lógica escolar
      const Student = require('../models/Student');
      const prioridad = Student.calculatePriority(grupo_etnico || 'ninguno', grado || 'Sin asignar', es_desplazado === 'si');
      
      // Normalizar la jornada para que cumpla con el ENUM v2 ('Mañana', 'Tarde')
      const jornadaNormalizada = jornada ? (jornada.charAt(0).toUpperCase() + jornada.slice(1).toLowerCase()) : 'Mañana';

      // Crear el registro del estudiante (sin matricula duplicada en estudiantes)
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
          jornadaNormalizada, 
          estrato || 1,
          codigoQR,
          grupo_etnico || 'ninguno',
          es_desplazado === 'si' ? 1 : 0,
          prioridad
        ]
      );

      const estudianteId = estudianteResult.insertId;

      // Crear registro de acudiente si se suministraron los datos requeridos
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
        } catch (acudienteError) {
          console.error('⚠️ Error registrando acudiente (no crítico):', acudienteError.message);
        }
      }

      console.log(`🎓 Estudiante registrado en espera de activacion: ${email}`);

      res.status(201).json({
        status: 'SUCCESS',
        message: 'Registro exitoso. Tu cuenta está pendiente de validación por secretaría.',
        data: {
          usuario_id: userId,
          estudiante_id: estudianteId,
          email: email,
          matricula: matricula,
          nombre: nombre,
          apellidos: apellidos,
          codigo_qr: codigoQR
        }
      });

    } catch (error) {
      console.error('❌ Error en registro de estudiante:', error.message);
      res.status(500).json({
        status: 'ERROR',
        message: error.code === 'ER_DUP_ENTRY' ? 'Ya existe un usuario con esos datos' : 'Error interno del servidor durante el registro'
      });
    }
  }

  // Obtener perfil del usuario autenticado
  static async getProfile(req, res) {
    try {
      const userId = req.user.id;
      
      const users = await database.query(
        'SELECT id, email, rol, estado, matricula FROM usuarios WHERE id = ?',
        [userId]
      );

      const user = users && users.length > 0 ? users[0] : null;
      if (!user) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Usuario no encontrado'
        });
      }

      let profileData = {
        id: user.id,
        email: user.email,
        rol: user.rol,
        estado: user.estado
      };

      // Si es estudiante, obtener datos de la tabla hija
      if (user.rol === 'estudiante') {
        const students = await database.query(
          'SELECT nombre, apellidos, telefono, grado, jornada FROM estudiantes WHERE usuario_id = ?',
          [user.id]
        );
        
        if (students && students.length > 0) {
          profileData.estudiante = {
            matricula: user.matricula, // Suministrado para retrocompatibilidad
            nombre: students[0].nombre,
            apellidos: students[0].apellidos,
            telefono: students[0].telefono,
            grado: students[0].grado,
            jornada: students[0].jornada
          };
        }
      }

      res.json({
        status: 'SUCCESS',
        data: profileData
      });

    } catch (error) {
      console.error('❌ Error obteniendo perfil:', error.message);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Cierre de sesión (Logout)
  static async logout(req, res) {
    try {
      // Si el usuario es alfabetizador, cerrar su sesión de trabajo automáticamente
      if (req.user && req.user.rol === 'alfabetizador') {
        try {
          // Obtener las sesiones activas sin cerrar (hora_fin es NULL)
          const sesionesActivas = await database.query(
            'SELECT id, hora_inicio FROM sesiones_trabajo WHERE usuario_id = ? AND hora_fin IS NULL',
            [req.user.id]
          );

          if (sesionesActivas && sesionesActivas.length > 0) {
            for (const sesion of sesionesActivas) {
              // Registrar hora_fin y calcular total de horas
              await database.query(
                `UPDATE sesiones_trabajo 
                 SET hora_fin = NOW(),
                     total_horas = TIMESTAMPDIFF(MINUTE, hora_inicio, NOW()) / 60
                 WHERE id = ?`,
                [sesion.id]
              );
            }
            console.log(`🔚 Sesiones de trabajo cerradas para alfabetizador ID: ${req.user.id}`);
          }
        } catch (sesionError) {
          console.error('⚠️ Error cerrando sesión de trabajo al logout:', sesionError.message);
        }
      }

      res.json({
        status: 'SUCCESS',
        message: 'Logout exitoso'
      });
    } catch (error) {
      console.error('❌ Error en logout:', error.message);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Solicitar token para recuperación de contraseña
  static async forgotPassword(req, res) {
    try {
      const { email } = req.body;

      const users = await database.query(
        'SELECT id FROM usuarios WHERE email = ?',
        [email]
      );

      if (!users || users.length === 0) {
        // Retornar éxito ficticio para evitar enumeración de cuentas por seguridad
        return res.json({
          status: 'SUCCESS',
          message: 'Si el email existe, recibirás instrucciones para recuperar tu contraseña'
        });
      }

      const resetToken = jwt.sign(
        { userId: users[0].id, type: 'password-reset' },
        process.env.JWT_SECRET || 'tu-clave-secreta-muy-segura',
        { expiresIn: '1h' }
      );

      // Simulación de envío de correo en entorno local
      console.log(`📧 Token de recuperación generado para ${email}: ${resetToken}`);

      res.json({
        status: 'SUCCESS',
        message: 'Token de recuperación enviado al correo electrónico'
      });

    } catch (error) {
      console.error('❌ Error en solicitud de forgot password:', error.message);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }

  // Procesar cambio de contraseña mediante token
  static async resetPassword(req, res) {
    try {
      const { token, newPassword } = req.body;

      let decoded;
      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET || 'tu-clave-secreta-muy-segura');
      } catch (error) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'Token inválido o expirado'
        });
      }

      if (decoded.type !== 'password-reset') {
        return res.status(400).json({
          status: 'ERROR',
          message: 'Token inválido'
        });
      }

      // Hashear la nueva contraseña (10 rondas)
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      // Actualizar la contraseña en la base de datos
      await database.query(
        'UPDATE usuarios SET password = ? WHERE id = ?',
        [hashedPassword, decoded.userId]
      );

      res.json({
        status: 'SUCCESS',
        message: 'Contraseña actualizada exitosamente'
      });

    } catch (error) {
      console.error('❌ Error en restablecimiento de password:', error.message);
      res.status(500).json({
        status: 'ERROR',
        message: 'Error interno del servidor'
      });
    }
  }
}

module.exports = AuthController;
