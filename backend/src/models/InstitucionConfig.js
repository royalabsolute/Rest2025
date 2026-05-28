// models/InstitucionConfig.js
const db = require('../config/database');

class InstitucionConfig {
    static async obtenerConfiguracion() {
        try {
            const rows = await db.query(
                'SELECT * FROM configuracion_institucional ORDER BY id DESC LIMIT 1'
            );
            
            if (!rows || rows.length === 0) {
                // Datos por defecto si no existe configuración
                return {
                    nombre_institucion: 'Institución Educativa San Antonio de Prado',
                    direccion: 'Cra. 77, 41 sur #02',
                    telefono: '3004154444',
                    nit: '901240123-4',
                    rector: 'Jhon Freddy',
                    coordinador: 'Don Edgar',
                    email: 'contacto@iesanantoniodeprado.edu.co',
                    logo_url: '/assets/images/iesadep.png',
                    limite_cupos_restaurante: 270
                };
            }
            
            return rows[0];
        } catch (error) {
            console.error('Error al obtener configuración institucional:', error);
            throw error;
        }
    }

    static async actualizarConfiguracion(datos) {
        try {
            const {
                nombre_institucion,
                direccion,
                telefono,
                nit,
                rector,
                coordinador,
                email,
                logo_url,
                limite_cupos_restaurante
            } = datos;

            // Verificar si ya existe un registro
            const existingRows = await db.query(
                'SELECT id FROM configuracion_institucional ORDER BY id DESC LIMIT 1'
            );

            if (existingRows && existingRows.length > 0) {
                // Actualizar el registro existente
                const updates = [];
                const values = [];

                if (nombre_institucion !== undefined) {
                    updates.push('nombre_institucion = ?');
                    values.push(nombre_institucion);
                }
                if (direccion !== undefined) {
                    updates.push('direccion = ?');
                    values.push(direccion);
                }
                if (telefono !== undefined) {
                    updates.push('telefono = ?');
                    values.push(telefono);
                }
                if (nit !== undefined) {
                    updates.push('nit = ?');
                    values.push(nit);
                }
                if (rector !== undefined) {
                    updates.push('rector = ?');
                    values.push(rector);
                }
                if (coordinador !== undefined) {
                    updates.push('coordinador = ?');
                    values.push(coordinador);
                }
                if (email !== undefined) {
                    updates.push('email = ?');
                    values.push(email);
                }
                if (logo_url !== undefined) {
                    updates.push('logo_url = ?');
                    values.push(logo_url);
                }
                if (limite_cupos_restaurante !== undefined) {
                    updates.push('limite_cupos_restaurante = ?');
                    values.push(limite_cupos_restaurante);
                }

                updates.push('updated_at = CURRENT_TIMESTAMP');
                values.push(existingRows[0].id);

                await db.query(`
                    UPDATE configuracion_institucional SET
                    ${updates.join(', ')}
                    WHERE id = ?
                `, values);
            } else {
                // Crear nuevo registro
                await db.query(`
                    INSERT INTO configuracion_institucional 
                    (nombre_institucion, direccion, telefono, nit, rector, coordinador, email, logo_url, limite_cupos_restaurante)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                `, [nombre_institucion, direccion, telefono, nit, rector, coordinador, email, logo_url, limite_cupos_restaurante || 270]);
            }

            return await this.obtenerConfiguracion();
        } catch (error) {
            console.error('Error al actualizar configuración institucional:', error);
            throw error;
        }
    }

    // Obtener el conteo actual de estudiantes registrados (validados)
    static async obtenerConteoEstudiantes() {
        try {
            const rows = await db.query(
                'SELECT COUNT(*) as total FROM usuarios WHERE rol = "estudiante" AND estado = "validado"'
            );
            
            return rows[0]?.total || 0;
        } catch (error) {
            console.error('Error al obtener conteo de estudiantes:', error);
            throw error;
        }
    }

    // Actualizar solo el límite de cupos
    static async actualizarLimiteCupos(limite) {
        try {
            const existingRows = await db.query(
                'SELECT id FROM configuracion_institucional ORDER BY id DESC LIMIT 1'
            );

            if (existingRows && existingRows.length > 0) {
                await db.query(`
                    UPDATE configuracion_institucional 
                    SET limite_cupos_restaurante = ?, updated_at = CURRENT_TIMESTAMP
                    WHERE id = ?
                `, [limite, existingRows[0].id]);
            } else {
                // Si no existe configuración, crear una con valores por defecto
                await db.query(`
                    INSERT INTO configuracion_institucional 
                    (nombre_institucion, direccion, telefono, nit, rector, coordinador, email, logo_url, limite_cupos_restaurante)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                `, [
                    'Institución Educativa San Antonio de Prado',
                    'Cra. 77, 41 sur #02',
                    '3004154444',
                    '901240123-4',
                    'Jhon Freddy',
                    'Don Edgar',
                    'contacto@iesanantoniodeprado.edu.co',
                    '/assets/images/iesadep.png',
                    limite
                ]);
            }

            return await this.obtenerConfiguracion();
        } catch (error) {
            console.error('Error al actualizar límite de cupos:', error);
            throw error;
        }
    }
}

module.exports = InstitucionConfig;
