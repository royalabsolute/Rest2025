const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt'); // Usamos bcrypt nativo que está en las dependencias de package.json
require('dotenv').config();

const config = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'restaurante_escolar_db'
};

async function seedAccounts() {
  let connection;
  try {
    console.log('🌱 Iniciando carga de cuentas de auditoría (Fase 1)...');
    connection = await mysql.createConnection(config);
    console.log('✅ Conexión a la base de datos establecida');

    // Definición de la contraseña común
    const plainPassword = 'Mega1321@';
    console.log(`🔐 Generando hash de bcrypt para la contraseña "${plainPassword}"...`);
    const hashedPassword = await bcrypt.hash(plainPassword, 12);
    console.log('✅ Hash de contraseña generado');

    // 1. Crear Administrador (Rector)
    const adminEmail = 'administrador@gmail.com';
    const adminMatricula = 'ADM999';
    let adminId;

    try {
      const [existingAdmin] = await connection.execute('SELECT id FROM usuarios WHERE email = ?', [adminEmail]);
      if (existingAdmin.length === 0) {
        const [result] = await connection.execute(`
          INSERT INTO usuarios (email, matricula, password, rol, estado, fecha_registro)
          VALUES (?, ?, ?, 'admin', 'validado', NOW())
        `, [adminEmail, adminMatricula, hashedPassword]);
        adminId = result.insertId;
        console.log(`✅ Usuario Administrador creado: ${adminEmail} (ID: ${adminId})`);
      } else {
        adminId = existingAdmin[0].id;
        console.log(`⚠️  Usuario Administrador ya existe: ${adminEmail} (ID: ${adminId})`);
      }
    } catch (err) {
      console.error(`❌ Error al crear Administrador: ${err.message}`);
    }

    // 2. Crear Operador de Comedor (Alfabetizador)
    const operatorEmail = 'operador@gmail.com';
    const operatorMatricula = 'ALF999';
    try {
      const [existingOperator] = await connection.execute('SELECT id FROM usuarios WHERE email = ?', [operatorEmail]);
      if (existingOperator.length === 0) {
        await connection.execute(`
          INSERT INTO usuarios (email, matricula, password, rol, estado, fecha_registro)
          VALUES (?, ?, ?, 'alfabetizador', 'validado', NOW())
        `, [operatorEmail, operatorMatricula, hashedPassword]);
        console.log(`✅ Usuario Operador/Alfabetizador creado: ${operatorEmail}`);
      } else {
        console.log(`⚠️  Usuario Operador/Alfabetizador ya existe: ${operatorEmail}`);
      }
    } catch (err) {
      console.error(`❌ Error al crear Operador: ${err.message}`);
    }

    // 3. Crear Estudiante
    const studentEmail = 'estudiante@gmail.com';
    const studentMatricula = 'EST999';
    try {
      const [existingStudent] = await connection.execute('SELECT id FROM usuarios WHERE email = ?', [studentEmail]);
      let studentUserId;

      if (existingStudent.length === 0) {
        const [result] = await connection.execute(`
          INSERT INTO usuarios (email, matricula, password, rol, estado, fecha_registro)
          VALUES (?, ?, ?, 'estudiante', 'validado', NOW())
        `, [studentEmail, studentMatricula, hashedPassword]);
        studentUserId = result.insertId;
        console.log(`✅ Usuario Estudiante creado en tabla 'usuarios': ${studentEmail}`);
      } else {
        studentUserId = existingStudent[0].id;
        console.log(`⚠️  Usuario Estudiante ya existe en tabla 'usuarios': ${studentEmail}`);
      }

      // Asegurar que exista la fila correspondiente en la tabla 'estudiantes'
      const [existingStudentData] = await connection.execute('SELECT id FROM estudiantes WHERE usuario_id = ?', [studentUserId]);
      if (existingStudentData.length === 0) {
        const qrCode = 'QR_EST_TEST_ESTUDIANTE';
        await connection.execute(`
          INSERT INTO estudiantes (usuario_id, nombre, apellidos, fecha_nacimiento, telefono, grado, jornada, estrato, codigo_qr, faltas_consecutivas)
          VALUES (?, 'Estudiante', 'Prueba', '2008-01-01', '3000000000', '10°1', 'Mañana', 2, ?, 0)
        `, [studentUserId, qrCode]);
        console.log(`✅ Datos de Estudiante creados en tabla 'estudiantes' con código QR: ${qrCode}`);
      } else {
        console.log('⚠️  Datos de Estudiante ya existen en la tabla \'estudiantes\'');
      }

    } catch (err) {
      console.error(`❌ Error al crear Estudiante: ${err.message}`);
    }

    // 4. Crear Cuenta Suplente (Usuario de acceso y fila en suplentes)
    const suplenteEmail = 'suplente@gmail.com';
    const suplenteMatricula = 'SUP999';
    try {
      const [existingSuplenteUser] = await connection.execute('SELECT id FROM usuarios WHERE email = ?', [suplenteEmail]);
      let suplenteUserId;

      if (existingSuplenteUser.length === 0) {
        const [result] = await connection.execute(`
          INSERT INTO usuarios (email, matricula, password, rol, estado, fecha_registro)
          VALUES (?, ?, ?, 'estudiante', 'validado', NOW())
        `, [suplenteEmail, suplenteMatricula, hashedPassword]);
        suplenteUserId = result.insertId;
        console.log(`✅ Usuario Suplente creado en tabla 'usuarios' (como rol estudiante para permitir acceso): ${suplenteEmail}`);
      } else {
        suplenteUserId = existingSuplenteUser[0].id;
        console.log(`⚠️  Usuario Suplente ya existe en tabla 'usuarios': ${suplenteEmail}`);
      }

      // Asegurar registro en la tabla 'suplentes'
      const [existingSuplenteData] = await connection.execute('SELECT id FROM suplentes WHERE nombres = ? AND apellidos = ?', ['Suplente', 'Prueba']);
      if (existingSuplenteData.length === 0) {
        await connection.execute(`
          INSERT INTO suplentes (nombres, apellidos, grado, jornada, fecha_registro, registrado_por, total_asistencias, activo)
          VALUES ('Suplente', 'Prueba', '10°2', 'Mañana', NOW(), ?, 0, 1)
        `, [adminId || 1]);
        console.log('✅ Datos de Suplente creados en tabla \'suplentes\' (Suplente Prueba, Grado 10°2)');
      } else {
        console.log('⚠️  Datos de Suplente ya existen en la tabla \'suplentes\'');
      }

    } catch (err) {
      console.error(`❌ Error al crear Suplente: ${err.message}`);
    }

    console.log('\n🎉 Proceso de Seeding de cuentas finalizado con éxito!');
    console.log('📊 Resumen de cuentas creadas con contraseña "Mega1321@":');
    console.log(`   - Administrador: ${adminEmail}`);
    console.log(`   - Operador/Alfabetizador: ${operatorEmail}`);
    console.log(`   - Estudiante: ${studentEmail}`);
    console.log(`   - Suplente: ${suplenteEmail}`);

  } catch (error) {
    console.error('❌ Error de conexión:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Conexión cerrada');
    }
  }
}

if (require.main === module) {
  seedAccounts();
}

module.exports = seedAccounts;
