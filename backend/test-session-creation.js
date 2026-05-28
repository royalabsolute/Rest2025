/**
 * Script de prueba para verificar creación de sesiones de trabajo
 */
const database = require('./src/config/database');

async function testSessionCreation() {
  try {
    console.log('🧪 Iniciando prueba de creación de sesiones...\n');

    // 1. Obtener el alfabetizador
    const alfabetizadores = await database.query(
      'SELECT id, email, rol FROM usuarios WHERE rol = ?',
      ['alfabetizador']
    );

    if (alfabetizadores.length === 0) {
      console.log('❌ No hay alfabetizadores en el sistema');
      process.exit(1);
    }

    const alfabetizador = alfabetizadores[0];
    console.log('👤 Alfabetizador encontrado:', alfabetizador.email, '(ID:', alfabetizador.id + ')');

    // 2. Verificar sesiones actuales
    const sesionesActuales = await database.query(
      'SELECT * FROM sesiones_trabajo WHERE usuario_id = ?',
      [alfabetizador.id]
    );
    console.log('📊 Sesiones existentes:', sesionesActuales.length);

    // 3. Simular creación de sesión (como en el login)
    console.log('\n🔨 Creando nueva sesión de trabajo...');
    
    const sesionesActivas = await database.query(
      'SELECT id FROM sesiones_trabajo WHERE usuario_id = ? AND hora_fin IS NULL',
      [alfabetizador.id]
    );

    console.log('📊 Sesiones activas encontradas:', sesionesActivas.length);

    if (!sesionesActivas || sesionesActivas.length === 0) {
      const resultado = await database.query(
        `INSERT INTO sesiones_trabajo (usuario_id, fecha, hora_inicio, tipo_sesion) 
         VALUES (?, CURDATE(), NOW(), 'alfabetizacion')`,
        [alfabetizador.id]
      );
      console.log('✅ Sesión creada con ID:', resultado.insertId);
    } else {
      console.log('ℹ️ Ya existe una sesión activa');
    }

    // 4. Verificar que se creó correctamente
    const sesionesFinales = await database.query(
      'SELECT * FROM sesiones_trabajo WHERE usuario_id = ? ORDER BY id DESC LIMIT 1',
      [alfabetizador.id]
    );

    if (sesionesFinales.length > 0) {
      console.log('\n✅ SESIÓN CREADA EXITOSAMENTE:');
      console.log(JSON.stringify(sesionesFinales[0], null, 2));
    }

    // 5. Probar la query del admin
    console.log('\n📊 Probando query de alfabetizadores del admin...');
    const queryAdmin = `
      SELECT 
        u.id as usuario_id,
        u.email,
        u.estado,
        COALESCE(COUNT(st.id), 0) as total_sesiones,
        COALESCE(SUM(
          CASE WHEN st.hora_fin IS NOT NULL 
          THEN TIMESTAMPDIFF(MINUTE, st.hora_inicio, st.hora_fin) 
          ELSE 0 END
        ), 0) as total_minutos_trabajados,
        COALESCE(MAX(st.fecha), 'Nunca') as ultima_sesion,
        COALESCE(SUM(
          CASE WHEN st.hora_fin IS NULL THEN 1 ELSE 0 END
        ), 0) as sesiones_activas
      FROM usuarios u
      LEFT JOIN sesiones_trabajo st ON u.id = st.usuario_id
      WHERE u.rol = 'alfabetizador'
      GROUP BY u.id, u.email, u.estado
    `;

    const resultadoAdmin = await database.query(queryAdmin);
    console.log('✅ Resultado query admin:');
    console.log(JSON.stringify(resultadoAdmin[0], null, 2));

    console.log('\n✅ PRUEBA COMPLETADA EXITOSAMENTE');

  } catch (error) {
    console.error('❌ Error en la prueba:', error);
    console.error('Stack:', error.stack);
  } finally {
    process.exit(0);
  }
}

testSessionCreation();
