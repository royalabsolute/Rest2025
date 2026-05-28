/**
 * Script para simular diferentes escenarios de login/logout
 */
const database = require('./src/config/database');

async function testScenarios() {
  try {
    console.log('🧪 PROBANDO ESCENARIOS DE LOGIN/LOGOUT\n');
    console.log('=' .repeat(80));

    const alfabetizadorId = 10;

    // ========== ESCENARIO 1: Login inicial ==========
    console.log('\n📍 ESCENARIO 1: Login por primera vez hoy');
    console.log('-'.repeat(80));
    
    let sesionesActivas = await database.query(
      'SELECT id FROM sesiones_trabajo WHERE usuario_id = ? AND hora_fin IS NULL',
      [alfabetizadorId]
    );
    console.log('Sesiones activas ANTES del login:', sesionesActivas.length);

    if (sesionesActivas.length === 0) {
      const result = await database.query(
        `INSERT INTO sesiones_trabajo (usuario_id, fecha, hora_inicio, tipo_sesion) 
         VALUES (?, CURDATE(), NOW(), 'alfabetizacion')`,
        [alfabetizadorId]
      );
      console.log('✅ Nueva sesión creada, ID:', result.insertId);
    } else {
      console.log('ℹ️ Ya hay sesión activa, no se crea otra');
    }

    // ========== ESCENARIO 2: Cerrar página sin hacer logout ==========
    console.log('\n📍 ESCENARIO 2: Cierras el navegador SIN hacer logout');
    console.log('-'.repeat(80));
    console.log('❌ La sesión QUEDA ABIERTA (sin hora_fin)');
    
    sesionesActivas = await database.query(
      'SELECT id, hora_inicio FROM sesiones_trabajo WHERE usuario_id = ? AND hora_fin IS NULL',
      [alfabetizadorId]
    );
    console.log('Sesiones activas (abiertas):', sesionesActivas.length);

    // ========== ESCENARIO 3: Login de nuevo (misma sesión abierta) ==========
    console.log('\n📍 ESCENARIO 3: Vuelves a iniciar sesión (sin haber cerrado la anterior)');
    console.log('-'.repeat(80));
    
    sesionesActivas = await database.query(
      'SELECT id FROM sesiones_trabajo WHERE usuario_id = ? AND hora_fin IS NULL',
      [alfabetizadorId]
    );
    console.log('Sesiones activas encontradas:', sesionesActivas.length);

    if (sesionesActivas.length === 0) {
      console.log('✅ Crearía una nueva sesión');
    } else {
      console.log('⚠️ NO crea otra sesión, usa la que ya está abierta');
      console.log('   Resultado: Sigues en la misma sesión que nunca cerraste');
    }

    // ========== ESCENARIO 4: Logout correcto ==========
    console.log('\n📍 ESCENARIO 4: Haces LOGOUT correctamente');
    console.log('-'.repeat(80));
    
    sesionesActivas = await database.query(
      'SELECT id, hora_inicio FROM sesiones_trabajo WHERE usuario_id = ? AND hora_fin IS NULL',
      [alfabetizadorId]
    );
    console.log('Sesiones activas a cerrar:', sesionesActivas.length);

    if (sesionesActivas.length > 0) {
      for (const sesion of sesionesActivas) {
        await database.query(
          `UPDATE sesiones_trabajo 
           SET hora_fin = NOW(),
               total_horas = TIMESTAMPDIFF(MINUTE, hora_inicio, NOW()) / 60
           WHERE id = ?`,
          [sesion.id]
        );
        console.log('✅ Sesión', sesion.id, 'cerrada correctamente');
      }
    }

    // Verificar estado final
    sesionesActivas = await database.query(
      'SELECT id FROM sesiones_trabajo WHERE usuario_id = ? AND hora_fin IS NULL',
      [alfabetizadorId]
    );
    console.log('Sesiones activas después del logout:', sesionesActivas.length);

    // ========== ESCENARIO 5: Login al día siguiente ==========
    console.log('\n📍 ESCENARIO 5: Login al día siguiente (nueva sesión)');
    console.log('-'.repeat(80));
    
    sesionesActivas = await database.query(
      'SELECT id FROM sesiones_trabajo WHERE usuario_id = ? AND hora_fin IS NULL',
      [alfabetizadorId]
    );
    console.log('Sesiones activas:', sesionesActivas.length);

    if (sesionesActivas.length === 0) {
      const result = await database.query(
        `INSERT INTO sesiones_trabajo (usuario_id, fecha, hora_inicio, tipo_sesion) 
         VALUES (?, CURDATE(), NOW(), 'alfabetizacion')`,
        [alfabetizadorId]
      );
      console.log('✅ Nueva sesión creada para hoy, ID:', result.insertId);
    }

    // ========== RESUMEN FINAL ==========
    console.log('\n' + '='.repeat(80));
    console.log('📊 RESUMEN FINAL DE SESIONES');
    console.log('='.repeat(80));

    const todasSesiones = await database.query(
      `SELECT id, fecha, hora_inicio, hora_fin, total_horas, 
              CASE WHEN hora_fin IS NULL THEN 'ACTIVA' ELSE 'CERRADA' END as estado
       FROM sesiones_trabajo 
       WHERE usuario_id = ? 
       ORDER BY fecha DESC, hora_inicio DESC`,
      [alfabetizadorId]
    );

    console.log(`\nTotal de sesiones: ${todasSesiones.length}`);
    console.table(todasSesiones.map(s => ({
      ID: s.id,
      Fecha: s.fecha.toISOString().split('T')[0],
      Inicio: s.hora_inicio.toISOString().split('T')[1].split('.')[0],
      Fin: s.hora_fin ? s.hora_fin.toISOString().split('T')[1].split('.')[0] : 'N/A',
      Horas: s.total_horas ? parseFloat(s.total_horas).toFixed(2) + 'h' : 'N/A',
      Estado: s.estado
    })));

    // Estadísticas del admin
    const stats = await database.query(
      `SELECT 
        COUNT(*) as total_sesiones,
        SUM(CASE WHEN hora_fin IS NULL THEN 1 ELSE 0 END) as sesiones_activas,
        SUM(CASE WHEN hora_fin IS NOT NULL THEN total_horas ELSE 0 END) as horas_totales
       FROM sesiones_trabajo 
       WHERE usuario_id = ?`,
      [alfabetizadorId]
    );

    console.log('\n📈 ESTADÍSTICAS (lo que ve el admin):');
    console.log('   • Total Sesiones:', stats[0].total_sesiones);
    console.log('   • Sesiones Activas:', stats[0].sesiones_activas);
    console.log('   • Horas Trabajadas:', stats[0].horas_totales ? parseFloat(stats[0].horas_totales).toFixed(2) + 'h' : '0h');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    process.exit(0);
  }
}

testScenarios();
