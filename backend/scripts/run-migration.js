const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

const dbName = process.env.DB_NAME || 'restaurante_escolar_db';

const configNoDb = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  multipleStatements: true
};

async function runMigration() {
  let connection;
  try {
    console.log('🔍 Conectando al servidor MySQL...');
    connection = await mysql.createConnection(configNoDb);
    console.log('✅ Conexión al servidor establecida');

    // Crear la base de datos si no existe
    console.log(`🔨 Asegurando existencia de base de datos "${dbName}"...`);
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;`);
    await connection.query(`USE \`${dbName}\`;`);
    console.log(`✅ Base de datos "${dbName}" seleccionada`);

    // Leer el archivo SQL de migración v2
    const migrationPath = path.join(__dirname, '..', '..', 'database', 'restaurante_escolar_db_v2.sql');
    console.log(`📄 Leyendo archivo de migración en: ${migrationPath}`);
    
    if (!fs.existsSync(migrationPath)) {
      throw new Error(`No se encontró el archivo de migración en: ${migrationPath}`);
    }

    const sqlContent = fs.readFileSync(migrationPath, 'utf8');
    
    console.log('🚀 Ejecutando script de migración v2...');
    await connection.query(sqlContent);
    console.log('🎉 ¡Migración correctiva v2 aplicada exitosamente!');

  } catch (error) {
    console.error('❌ Error durante la migración:', error.message);
    console.error('💡 Verifica que XAMPP (MySQL) esté encendido y que las credenciales en backend/.env sean correctas.');
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Conexión cerrada');
    }
  }
}

if (require.main === module) {
  runMigration();
}

module.exports = runMigration;
