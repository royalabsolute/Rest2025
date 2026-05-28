/**
 * Script para cerrar sesiones activas y calcular horas
 */
const database = require('./src/config/database');

async function closeActiveSessions() {
  try {
    console.log('🔚 Cerrando sesiones activas...\n');

    // Obtener sesiones activas
    const sesionesActivas = await database.query(
      'SELECT id, usuario_id, hora_inicio FROM sesiones_trabajo WHERE hora_fin IS NULL'
    );

    console.log('📊 Sesiones activas encontradas:', sesionesActivas.length);

    if (sesionesActivas.length === 0) {
      console.log('ℹ️ No hay sesiones activas para cerrar');
      process.exit(0);
    }

    for (const sesion of sesionesActivas) {
      console.log('\n🔨 Cerrando sesión ID:', sesion.id);
      
      const resultado = await database.query(
        `UPDATE sesiones_trabajo 
         SET hora_fin = NOW(),
             total_horas = TIMESTAMPDIFF(MINUTE, hora_inicio, NOW()) / 60
         WHERE id = ?`,
        [sesion.id]
      );

      console.log('✅ Sesión cerrada, rows affected:', resultado.affectedRows);

      // Verificar el resultado
      const sesionActualizada = await database.query(
        'SELECT * FROM sesiones_trabajo WHERE id = ?',
        [sesion.id]
      );

      console.log('📊 Sesión actualizada:', {
        id: sesionActualizada[0].id,
        hora_inicio: sesionActualizada[0].hora_inicio,
        hora_fin: sesionActualizada[0].hora_fin,
        total_horas: sesionActualizada[0].total_horas
      });
    }

    console.log('\n✅ TODAS LAS SESIONES CERRADAS EXITOSAMENTE');

  } catch (error) {
    console.error('❌ Error cerrando sesiones:', error);
  } finally {
    process.exit(0);
  }
}

closeActiveSessions();
