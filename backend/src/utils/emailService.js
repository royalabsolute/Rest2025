const nodemailer = require('nodemailer');
const fs = require('fs').promises;
const path = require('path');

class EmailService {
  constructor() {
    this.transporter = null;
    this.initialized = false;
  }

  /**
   * Inicializar el transportador de email
   */
  async initialize() {
    if (this.initialized) return;

    try {
      // Configuración del transportador
      // Para producción, usar variables de entorno
      const emailConfig = {
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.EMAIL_PORT || '587'),
        secure: process.env.EMAIL_SECURE === 'true', // true for 465, false for other ports
        auth: {
          user: process.env.EMAIL_USER || '', // Tu email
          pass: process.env.EMAIL_PASS || ''  // Tu contraseña de aplicación
        }
      };

      // Si no hay credenciales configuradas, usar modo de prueba con Ethereal
      if (!emailConfig.auth.user || !emailConfig.auth.pass) {
        console.warn('⚠️ No hay credenciales de email configuradas. Usando cuenta de prueba Ethereal...');
        const testAccount = await nodemailer.createTestAccount();
        emailConfig.host = 'smtp.ethereal.email';
        emailConfig.port = 587;
        emailConfig.secure = false;
        emailConfig.auth = {
          user: testAccount.user,
          pass: testAccount.pass
        };
        console.log('📧 Cuenta de prueba creada:', testAccount.user);
      }

      this.transporter = nodemailer.createTransport(emailConfig);

      // Verificar la conexión
      await this.transporter.verify();
      this.initialized = true;
      console.log('✅ Servicio de email inicializado correctamente');
    } catch (error) {
      console.error('❌ Error inicializando servicio de email:', error);
      throw error;
    }
  }

  /**
   * Cargar plantilla HTML de email
   * @param {string} templateName - Nombre del archivo de plantilla (sin extensión)
   * @param {object} variables - Variables para reemplazar en la plantilla
   */
  async loadTemplate(templateName, variables = {}) {
    try {
      const templatePath = path.join(__dirname, '..', 'templates', 'emails', `${templateName}.html`);
      let html = await fs.readFile(templatePath, 'utf-8');

      // Reemplazar variables en la plantilla {{variable}}
      Object.keys(variables).forEach(key => {
        const regex = new RegExp(`{{${key}}}`, 'g');
        html = html.replace(regex, variables[key]);
      });

      return html;
    } catch (error) {
      console.error(`❌ Error cargando plantilla ${templateName}:`, error);
      throw error;
    }
  }

  /**
   * Enviar email genérico
   */
  async sendEmail({ to, subject, html, text }) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      const info = await this.transporter.sendMail({
        from: `"Restaurante Escolar I.E. San Antonio" <${process.env.EMAIL_USER || 'noreply@restaurante.edu.co'}>`,
        to,
        subject,
        text,
        html
      });

      console.log('✅ Email enviado:', info.messageId);
      
      // Si estamos usando Ethereal, mostrar URL de previsualización
      if (info.messageId && process.env.NODE_ENV !== 'production') {
        console.log('🔗 Vista previa del email:', nodemailer.getTestMessageUrl(info));
      }

      return {
        success: true,
        messageId: info.messageId,
        previewUrl: nodemailer.getTestMessageUrl(info)
      };
    } catch (error) {
      console.error('❌ Error enviando email:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Enviar notificación de estudiante validado
   */
  async sendEstudianteValidadoEmail(estudiante, acudiente) {
    try {
      const html = await this.loadTemplate('estudiante-validado', {
        nombre_estudiante: `${estudiante.nombre} ${estudiante.apellidos}`,
        matricula: estudiante.matricula || 'N/A',
        grado: estudiante.grado || 'N/A',
        jornada: estudiante.jornada || 'N/A',
        nombre_acudiente: acudiente ? `${acudiente.nombre} ${acudiente.apellidos}` : 'N/A',
        fecha: new Date().toLocaleDateString('es-ES', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        })
      });

      // Enviar a estudiante
      const emailEstudiante = estudiante.email;
      if (emailEstudiante) {
        await this.sendEmail({
          to: emailEstudiante,
          subject: '✅ Tu inscripción al Restaurante Escolar ha sido APROBADA',
          html
        });
      }

      // Enviar a acudiente si existe
      if (acudiente && acudiente.email) {
        await this.sendEmail({
          to: acudiente.email,
          subject: `✅ Inscripción APROBADA - ${estudiante.nombre} ${estudiante.apellidos}`,
          html
        });
      }

      return { success: true };
    } catch (error) {
      console.error('Error enviando email de validación:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Enviar notificación de estudiante rechazado
   */
  async sendEstudianteRechazadoEmail(estudiante, acudiente, motivo) {
    try {
      const html = await this.loadTemplate('estudiante-rechazado', {
        nombre_estudiante: `${estudiante.nombre} ${estudiante.apellidos}`,
        matricula: estudiante.matricula || 'N/A',
        motivo: motivo || 'No se especificó un motivo',
        nombre_acudiente: acudiente ? `${acudiente.nombre} ${acudiente.apellidos}` : 'N/A',
        fecha: new Date().toLocaleDateString('es-ES', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        })
      });

      // Enviar a estudiante
      const emailEstudiante = estudiante.email;
      if (emailEstudiante) {
        await this.sendEmail({
          to: emailEstudiante,
          subject: '❌ Tu inscripción al Restaurante Escolar ha sido RECHAZADA',
          html
        });
      }

      // Enviar a acudiente
      if (acudiente && acudiente.email) {
        await this.sendEmail({
          to: acudiente.email,
          subject: `❌ Inscripción RECHAZADA - ${estudiante.nombre} ${estudiante.apellidos}`,
          html
        });
      }

      return { success: true };
    } catch (error) {
      console.error('Error enviando email de rechazo:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Enviar notificación de estudiante eliminado
   */
  async sendEstudianteEliminadoEmail(estudiante, acudiente, motivo) {
    try {
      const html = await this.loadTemplate('estudiante-eliminado', {
        nombre_estudiante: `${estudiante.nombre} ${estudiante.apellidos}`,
        matricula: estudiante.matricula || 'N/A',
        motivo: motivo || 'No se especificó un motivo',
        nombre_acudiente: acudiente ? `${acudiente.nombre} ${acudiente.apellidos}` : 'N/A',
        fecha: new Date().toLocaleDateString('es-ES', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        })
      });

      // Enviar a estudiante
      const emailEstudiante = estudiante.email;
      if (emailEstudiante) {
        await this.sendEmail({
          to: emailEstudiante,
          subject: '🗑️ Has sido ELIMINADO del Restaurante Escolar',
          html
        });
      }

      // Enviar a acudiente
      if (acudiente && acudiente.email) {
        await this.sendEmail({
          to: acudiente.email,
          subject: `🗑️ ELIMINACIÓN del Restaurante - ${estudiante.nombre} ${estudiante.apellidos}`,
          html
        });
      }

      return { success: true };
    } catch (error) {
      console.error('Error enviando email de eliminación:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Enviar notificación de asistencia rechazada
   */
  async sendAsistenciaRechazadaEmail(estudiante, acudiente, fecha, hora, motivo) {
    try {
      const html = await this.loadTemplate('asistencia-rechazada', {
        nombre_estudiante: `${estudiante.nombre} ${estudiante.apellidos}`,
        matricula: estudiante.matricula || 'N/A',
        grado: estudiante.grado || 'N/A',
        fecha: new Date(fecha).toLocaleDateString('es-ES', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        }),
        hora: hora,
        motivo: motivo || 'No se especificó un motivo',
        nombre_acudiente: acudiente ? `${acudiente.nombre} ${acudiente.apellidos}` : 'N/A'
      });

      // Enviar a estudiante
      const emailEstudiante = estudiante.email;
      if (emailEstudiante) {
        await this.sendEmail({
          to: emailEstudiante,
          subject: '🚫 Entrada al Restaurante RECHAZADA',
          html
        });
      }

      // Enviar a acudiente
      if (acudiente && acudiente.email) {
        await this.sendEmail({
          to: acudiente.email,
          subject: `🚫 Entrada RECHAZADA - ${estudiante.nombre} ${estudiante.apellidos}`,
          html
        });
      }

      return { success: true };
    } catch (error) {
      console.error('Error enviando email de asistencia rechazada:', error);
      return { success: false, error: error.message };
    }
  }
}

// Exportar instancia única (singleton)
const emailService = new EmailService();
module.exports = emailService;
