// controllers/configController.js
const InstitucionConfig = require('../models/InstitucionConfig');

class ConfigController {
    // Obtener configuración institucional
    static async obtenerConfiguracion(req, res) {
        try {
            console.log('Obteniendo configuración institucional...');
            
            const config = await InstitucionConfig.obtenerConfiguracion();
            
            console.log('Configuración obtenida:', config);
            
            res.json({
                success: true,
                data: config
            });
        } catch (error) {
            console.error('Error al obtener configuración:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    // Actualizar configuración institucional (solo admin)
    static async actualizarConfiguracion(req, res) {
        try {
            console.log('📝 Actualizando configuración institucional...');
            console.log('📊 Datos recibidos:', req.body);
            
            // TEMPORALMENTE COMENTADO PARA DEBUG
            // const { rol } = req.user;
            // if (rol !== 'admin') {
            //     return res.status(403).json({
            //         success: false,
            //         message: 'No tienes permisos para realizar esta acción'
            //     });
            // }

            const {
                nombre_institucion,
                direccion,
                telefono,
                nit,
                rector,
                coordinador,
                email,
                logo_url
            } = req.body;

            // Validaciones básicas
            if (!nombre_institucion || !direccion || !telefono || !nit) {
                return res.status(400).json({
                    success: false,
                    message: 'Todos los campos obligatorios deben ser proporcionados'
                });
            }

            const configActualizada = await InstitucionConfig.actualizarConfiguracion({
                nombre_institucion,
                direccion,
                telefono,
                nit,
                rector: rector || 'Jhon Freddy',
                coordinador: coordinador || 'Don Edgar',
                email: email || 'contacto@iesanantoniodeprado.edu.co',
                logo_url: logo_url || '/assets/images/iesadep.png'
            });

            console.log('✅ Configuración actualizada exitosamente');

            res.json({
                success: true,
                message: 'Configuración actualizada exitosamente',
                data: configActualizada
            });

        } catch (error) {
            console.error('❌ Error al actualizar configuración:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    // Obtener estadísticas de cupos del restaurante
    static async obtenerEstadisticasCupos(req, res) {
        try {
            console.log('📊 Obteniendo estadísticas de cupos...');
            
            const configuracion = await InstitucionConfig.obtenerConfiguracion();
            const conteoActual = await InstitucionConfig.obtenerConteoEstudiantes();
            const limiteMaximo = configuracion.limite_cupos_restaurante || 270;
            
            const porcentajeOcupacion = Math.round((conteoActual / limiteMaximo) * 100);
            const cuposDisponibles = Math.max(0, limiteMaximo - conteoActual);
            
            console.log(`✅ Cupos: ${conteoActual}/${limiteMaximo} (${porcentajeOcupacion}%)`);
            
            res.json({
                success: true,
                data: {
                    limiteMaximo,
                    conteoActual,
                    cuposDisponibles,
                    porcentajeOcupacion,
                    cuposCompletos: conteoActual >= limiteMaximo
                }
            });
        } catch (error) {
            console.error('❌ Error al obtener estadísticas de cupos:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }

    // Actualizar solo el límite de cupos
    static async actualizarLimiteCupos(req, res) {
        try {
            console.log('📝 Actualizando límite de cupos...');
            
            const { limite_cupos_restaurante } = req.body;
            
            if (!limite_cupos_restaurante || limite_cupos_restaurante < 1) {
                return res.status(400).json({
                    success: false,
                    message: 'El límite de cupos debe ser un número mayor a 0'
                });
            }
            
            const configActualizada = await InstitucionConfig.actualizarLimiteCupos(limite_cupos_restaurante);
            const conteoActual = await InstitucionConfig.obtenerConteoEstudiantes();
            
            console.log(`✅ Límite actualizado a ${limite_cupos_restaurante} (actual: ${conteoActual})`);
            
            res.json({
                success: true,
                message: 'Límite de cupos actualizado exitosamente',
                data: {
                    limiteMaximo: configActualizada.limite_cupos_restaurante,
                    conteoActual
                }
            });
        } catch (error) {
            console.error('❌ Error al actualizar límite de cupos:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor',
                error: error.message
            });
        }
    }
}

module.exports = ConfigController;
