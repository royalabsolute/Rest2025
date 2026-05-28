const mysql = require('mysql2/promise');
require('dotenv').config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'restaurante_escolar_db',
  charset: 'utf8mb4',
  timezone: 'local'
};

class Database {
  constructor() {
    this.pool = mysql.createPool({
      ...dbConfig,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });
  }

  async query(sql, params = []) {
    try {
      const [results] = await this.pool.execute(sql, params);
      return results;
    } catch (error) {
      console.error('Database query error:', error);
      throw error;
    }
  }

  async getConnection() {
    return await this.pool.getConnection();
  }

  async testConnection() {
    try {
      const connection = await this.getConnection();
      console.log('✅ Conexión a la base de datos exitosa');
      connection.release();
      return true;
    } catch (error) {
      console.error('❌ Error de conexión a la base de datos:', error);
      return false;
    }
  }
}

module.exports = new Database();