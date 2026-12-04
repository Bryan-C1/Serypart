const pool = require('../config/db');

async function getAll() {
  const [rows] = await pool.query(
    `SELECT id_notificacion AS id, tipo AS type, id_registro AS record_id,
            titulo AS title, mensaje AS message, categoria AS category,
            DATE_FORMAT(fecha_creacion, '%Y-%m-%dT%H:%i:%s') AS created_at
       FROM notificaciones
      ORDER BY id_notificacion DESC
      LIMIT 100`
  );
  return rows;
}

module.exports = { getAll };
