/**
 * Utilidades para mapear valores de jornada entre frontend y base de datos
 * La base de datos tiene valores mal codificados debido a problemas de charset
 */

// Mapeo de frontend (correcto) -> base de datos (mal codificado)
const FRONTEND_TO_DB = {
  'mañana': 'ma├▒ana',
  'tarde': 'tarde',
  'noche': 'noche',
  'jornada_unica': 'jornada_unica',
  '': ''
};

// Mapeo de base de datos (mal codificado) -> frontend (correcto)
const DB_TO_FRONTEND = {
  'ma├▒ana': 'mañana',
  'tarde': 'tarde',
  'noche': 'noche',
  'jornada_unica': 'jornada_unica',
  '': ''
};

/**
 * Mapea una jornada del frontend al formato de la base de datos
 * @param {string} jornadaFrontend - Valor de jornada del frontend
 * @returns {string} - Valor mapeado para la base de datos
 */
function mapToDatabase(jornadaFrontend) {
  return FRONTEND_TO_DB[jornadaFrontend] || '';
}

/**
 * Mapea una jornada de la base de datos al formato del frontend
 * @param {string} jornadaDB - Valor de jornada de la base de datos
 * @returns {string} - Valor mapeado para el frontend
 */
function mapToFrontend(jornadaDB) {
  return DB_TO_FRONTEND[jornadaDB] || jornadaDB;
}

/**
 * Mapea un array de objetos con jornada de DB a frontend
 * @param {Array} objects - Array de objetos que contienen jornada
 * @returns {Array} - Array con jornadas mapeadas
 */
function mapArrayToFrontend(objects) {
  return objects.map(obj => {
    if (obj.jornada) {
      obj.jornada = mapToFrontend(obj.jornada);
    }
    return obj;
  });
}

module.exports = {
  mapToDatabase,
  mapToFrontend,
  mapArrayToFrontend
};