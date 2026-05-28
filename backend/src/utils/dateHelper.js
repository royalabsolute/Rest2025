/**
 * Helper de Fechas y Zona Horaria para Colombia (America/Bogota)
 * Evita la desincronización entre la hora del servidor (UTC) y la hora local.
 */

/**
 * Obtiene la fecha actual en Colombia en formato YYYY-MM-DD
 * @returns {string} - Fecha en formato YYYY-MM-DD
 */
function getColombiaDate() {
  const date = new Date();
  return date.toLocaleString('sv-SE', { timeZone: 'America/Bogota' }).split(' ')[0];
}

/**
 * Obtiene la fecha y hora actual en Colombia en formato YYYY-MM-DD HH:mm:ss
 * @returns {string} - Fecha y hora en formato YYYY-MM-DD HH:mm:ss
 */
function getColombiaDateTime() {
  const date = new Date();
  return date.toLocaleString('sv-SE', { timeZone: 'America/Bogota' });
}

/**
 * Verifica si una fecha específica (YYYY-MM-DD) corresponde a un fin de semana (sábado o domingo)
 * @param {string} dateStr - Fecha en formato YYYY-MM-DD
 * @returns {boolean} - true si es fin de semana, false en caso contrario
 */
function isWeekend(dateStr) {
  if (!dateStr) return false;
  // Forzar la creación de la fecha con la zona horaria de Colombia para consistencia
  const date = new Date(`${dateStr}T00:00:00-05:00`);
  const day = date.getDay();
  return day === 0 || day === 6; // 0 = Domingo, 6 = Sábado
}

module.exports = {
  getColombiaDate,
  getColombiaDateTime,
  isWeekend
};
