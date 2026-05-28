const database = require('../config/database');
const qrcode = require('qrcode');
const { getColombiaDate, getColombiaDateTime } = require('../utils/dateHelper');

/**
 * qrController — Controlador de Control de Acceso y Asistencia
 * ─────────────────────────────────────────────────────────────
 * Todas las consultas usan parámetros preparados (?), lo que
 * elimina por diseño el riesgo de SQL Injection.
 *
 * Fuente única de cupos: configuracion_institucional.limite_cupos_restaurante
 * Duplicados: cubiertos por el UNIQUE KEY `unique_asistencia` (estudiante_id, fecha)
 *             ya definido en la base de datos v2.
 */

// ─────────────────────────────────────────────────────────────
// Helper: Obtener el límite de cupos desde la fuente única (v2)
// ─────────────────────────────────────────────────────────────
async function obtenerLimiteYAforo() {
  const [config] = await database.query(
    'SELECT limite_cupos_restaurante FROM configuracion_institucional WHERE id = 1 LIMIT 1'
  );
  const limite = config?.limite_cupos_restaurante || 270;

  const [aforo] = await database.query(
    'SELECT COUNT(*) AS total FROM asistencias WHERE fecha = ?',
    [getColombiaDate()]
  );
  const ocupados = aforo?.total || 0;

  return { limite, ocupados, disponibles: limite - ocupados };
}

// ─────────────────────────────────────────────────────────────
// Helper: Fecha y hora locales como strings para la BD
// ─────────────────────────────────────────────────────────────
function getFechaHoraLocal() {
  const fecha = getColombiaDate();
  const dateTimeStr = getColombiaDateTime(); // YYYY-MM-DD HH:mm:ss
  const hora = dateTimeStr.split(' ')[1];
  return { fecha, hora };
}

const qrController = {

  // ──────────────────────────────────────────────────────────
  // POST /api/qr/validate-attendance
  // Valida el QR de un estudiante y registra su asistencia
  // ──────────────────────────────────────────────────────────
  validateQRAndRegisterAttendance: async (req, res) => {
    try {
      const { codigo_qr } = req.body;
      const registrado_por = req.user.id; // Siempre se usa el ID del usuario autenticado

      if (!codigo_qr) {
        return res.status(400).json({ status: 'ERROR', message: 'Código QR requerido' });
      }

      // 1. Verificar cupos disponibles (Fuente única: configuracion_institucional)
      const { limite, ocupados, disponibles } = await obtenerLimiteYAforo();
      if (disponibles <= 0) {
        return res.status(409).json({
          status: 'CUPO_COMPLETO',
          message: `El restaurante escolar ha alcanzado su límite de ${limite} estudiantes por hoy.`,
          data: { limite, ocupados }
        });
      }

      // 2. Buscar al estudiante por código QR (SELECT mínimo — solo campos necesarios)
      const estudiantes = await database.query(
        `SELECT e.id, e.nombre, e.apellidos, e.grado, e.jornada, u.estado
         FROM estudiantes e
         INNER JOIN usuarios u ON e.usuario_id = u.id
         WHERE e.codigo_qr = ?
         LIMIT 1`,
        [codigo_qr]
      );

      if (!estudiantes || estudiantes.length === 0) {
        return res.status(404).json({ status: 'QR_INVALIDO', message: 'Código QR no registrado en el sistema' });
      }

      const est = estudiantes[0];

      // 3. Verificar que el usuario esté activo/validado
      if (est.estado !== 'validado' && est.estado !== 'activo') {
        return res.status(403).json({
          status: 'USUARIO_INACTIVO',
          message: 'La cuenta del estudiante no está validada. Contáctese con secretaría.'
        });
      }

      // 4. Prevención de doble almuerzo — verificar asistencia existente hoy
      //    La BD tiene UNIQUE KEY (estudiante_id, fecha), esto es una verificación previa amigable
      const { fecha, hora } = getFechaHoraLocal();
      const [asistenciaExistente] = await database.query(
        'SELECT id FROM asistencias WHERE estudiante_id = ? AND fecha = ? LIMIT 1',
        [est.id, fecha]
      );

      if (asistenciaExistente) {
        return res.status(409).json({
          status: 'YA_REGISTRADO',
          message: `${est.nombre} ${est.apellidos} ya tiene asistencia registrada hoy.`,
          data: {
            nombre: est.nombre,
            apellidos: est.apellidos,
            grado: est.grado
          }
        });
      }

      // 5. Registrar asistencia (INSERT con parámetros preparados — a prueba de SQL Injection)
      const result = await database.query(
        `INSERT INTO asistencias (estudiante_id, fecha, hora_entrada, metodo_registro, registrado_por, validado)
         VALUES (?, ?, ?, 'escaner', ?, 1)`,
        [est.id, fecha, hora, registrado_por]
      );

      // 6. Respuesta ultraligera — solo lo que la UI de escaneo necesita para limpiar la cámara
      return res.status(201).json({
        status: 'SUCCESS',
        data: {
          asistencia_id: result.insertId,
          nombre: est.nombre,
          apellidos: est.apellidos,
          grado: est.grado,
          jornada: est.jornada,
          hora_entrada: hora,
          cupos: { ocupados: ocupados + 1, limite, disponibles: disponibles - 1 }
        }
      });

    } catch (error) {
      // La restricción UNIQUE de la BD actúa como segunda línea de defensa anti-doble registro
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
          status: 'YA_REGISTRADO',
          message: 'Este estudiante ya tiene asistencia registrada para hoy.'
        });
      }
      console.error('❌ Error en validateQRAndRegisterAttendance:', error.message);
      return res.status(500).json({ status: 'ERROR', message: 'Error interno del servidor' });
    }
  },

  // ──────────────────────────────────────────────────────────
  // POST /api/qr/register-suplente
  // Registra la asistencia de un estudiante suplente
  // (Los suplentes no tienen código QR — se seleccionan por ID)
  // ──────────────────────────────────────────────────────────
  registerSuplenteAttendance: async (req, res) => {
    try {
      const { suplente_id } = req.body;
      const registrado_por = req.user.id;

      if (!suplente_id) {
        return res.status(400).json({ status: 'ERROR', message: 'ID de suplente requerido' });
      }

      // 1. Verificar cupos disponibles
      const { limite, ocupados, disponibles } = await obtenerLimiteYAforo();
      if (disponibles <= 0) {
        return res.status(409).json({
          status: 'CUPO_COMPLETO',
          message: `El restaurante escolar ha alcanzado su límite de ${limite} estudiantes por hoy.`,
          data: { limite, ocupados }
        });
      }

      // 2. Verificar que el suplente existe y está activo
      const suplentes = await database.query(
        'SELECT id, nombres, apellidos, grado, jornada, activo FROM suplentes WHERE id = ? LIMIT 1',
        [suplente_id]
      );

      if (!suplentes || suplentes.length === 0) {
        return res.status(404).json({ status: 'ERROR', message: 'Suplente no encontrado' });
      }

      const suplente = suplentes[0];

      if (!suplente.activo) {
        return res.status(403).json({ status: 'ERROR', message: 'El suplente no está activo en el sistema' });
      }

      // 3. Prevenir doble registro del suplente en el mismo día
      const { fecha, hora } = getFechaHoraLocal();
      const [asistenciaExistente] = await database.query(
        'SELECT id FROM asistencias_suplentes WHERE suplente_id = ? AND fecha = ? LIMIT 1',
        [suplente_id, fecha]
      );

      if (asistenciaExistente) {
        return res.status(409).json({
          status: 'YA_REGISTRADO',
          message: `${suplente.nombres} ${suplente.apellidos} ya tiene asistencia registrada hoy.`
        });
      }

      // 4. Insertar en la tabla correcta de suplentes (base de datos v2)
      const result = await database.query(
        `INSERT INTO asistencias_suplentes (suplente_id, fecha, hora_entrada, registrado_por)
         VALUES (?, ?, ?, ?)`,
        [suplente_id, fecha, hora, registrado_por]
      );

      // 5. Incrementar el contador de asistencias totales del suplente
      await database.query(
        'UPDATE suplentes SET total_asistencias = total_asistencias + 1 WHERE id = ?',
        [suplente_id]
      );

      return res.status(201).json({
        status: 'SUCCESS',
        data: {
          asistencia_id: result.insertId,
          nombres: suplente.nombres,
          apellidos: suplente.apellidos,
          grado: suplente.grado,
          jornada: suplente.jornada,
          hora_entrada: hora,
          cupos: { ocupados: ocupados + 1, limite, disponibles: disponibles - 1 }
        }
      });

    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
          status: 'YA_REGISTRADO',
          message: 'Este suplente ya tiene asistencia registrada para hoy.'
        });
      }
      console.error('❌ Error en registerSuplenteAttendance:', error.message);
      return res.status(500).json({ status: 'ERROR', message: 'Error interno del servidor' });
    }
  },

  // ──────────────────────────────────────────────────────────
  // POST /api/qr/generate/:id
  // Genera o regenera el código QR de un estudiante
  // ──────────────────────────────────────────────────────────
  generateStudentQR: async (req, res) => {
    try {
      const { id } = req.params;

      const estudiantes = await database.query(
        'SELECT id, nombre, apellidos FROM estudiantes WHERE id = ? LIMIT 1',
        [id]
      );

      if (!estudiantes || estudiantes.length === 0) {
        return res.status(404).json({ status: 'ERROR', message: 'Estudiante no encontrado' });
      }

      const est = estudiantes[0];
      const qrCode = `QR_EST_${Date.now()}_${id}`;

      await database.query(
        'UPDATE estudiantes SET codigo_qr = ?, qr_usado = 0 WHERE id = ?',
        [qrCode, id]
      );

      // Generar el QR como Data URL para mostrar en el frontend sin almacenar archivo
      const qrDataUrl = await qrcode.toDataURL(qrCode, { width: 300 });

      return res.json({
        status: 'SUCCESS',
        data: {
          estudiante_id: id,
          nombre: est.nombre,
          apellidos: est.apellidos,
          codigo_qr: qrCode,
          qr_image: qrDataUrl
        }
      });

    } catch (error) {
      console.error('❌ Error en generateStudentQR:', error.message);
      return res.status(500).json({ status: 'ERROR', message: 'Error interno del servidor' });
    }
  },

  // ──────────────────────────────────────────────────────────
  // GET /api/qr/student/:codigo_qr
  // Consulta datos de un estudiante por código QR (sin registrar asistencia)
  // ──────────────────────────────────────────────────────────
  getStudentByQR: async (req, res) => {
    try {
      const { codigo_qr } = req.params;

      const estudiantes = await database.query(
        `SELECT e.id, e.nombre, e.apellidos, e.grado, e.jornada, e.foto_perfil,
                u.email, u.estado, u.matricula
         FROM estudiantes e
         INNER JOIN usuarios u ON e.usuario_id = u.id
         WHERE e.codigo_qr = ?
         LIMIT 1`,
        [codigo_qr]
      );

      if (!estudiantes || estudiantes.length === 0) {
        return res.status(404).json({ status: 'ERROR', message: 'Código QR no encontrado' });
      }

      // Verificar si ya tiene asistencia hoy para informar al operador
      const { fecha } = getFechaHoraLocal();
      const [asistenciaHoy] = await database.query(
        'SELECT id, hora_entrada FROM asistencias WHERE estudiante_id = ? AND fecha = ? LIMIT 1',
        [estudiantes[0].id, fecha]
      );

      return res.json({
        status: 'SUCCESS',
        data: {
          ...estudiantes[0],
          asistencia_hoy: asistenciaHoy ? {
            registrada: true,
            hora_entrada: asistenciaHoy.hora_entrada
          } : { registrada: false }
        }
      });

    } catch (error) {
      console.error('❌ Error en getStudentByQR:', error.message);
      return res.status(500).json({ status: 'ERROR', message: 'Error interno del servidor' });
    }
  }
};

module.exports = qrController;
