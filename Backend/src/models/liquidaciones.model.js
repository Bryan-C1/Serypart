const pool = require('../config/db');

function validationError(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function validateDate(value, label) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw validationError(`${label} no válida.`);
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw validationError(`${label} no válida.`);
  }
  return value;
}

async function getResumen(desdeValue, hastaValue) {
  const desde = validateDate(desdeValue, 'La fecha desde');
  const hasta = validateDate(hastaValue, 'La fecha hasta');
  if (desde > hasta) {
    throw validationError('La fecha desde debe ser anterior o igual a la fecha hasta.');
  }

  const [rows] = await pool.query(
    `SELECT m.id_mecanico, u.nombre, u.apellido,
            COUNT(l.id_venta) AS cantidad_liquidaciones,
            COALESCE(SUM(l.total_liquidado), 0) AS total_liquidado,
            DATE_FORMAT(MAX(l.fecha_venta), '%Y-%m-%d') AS ultima_fecha
       FROM mecanicos m
       JOIN usuarios u ON u.id_usuario = m.id_usuario
       LEFT JOIN (
         SELECT a.id_mecanico, v.id_venta, DATE(v.fecha_venta) AS fecha_venta,
                SUM(dv.subtotal) AS total_liquidado
           FROM venta v
           JOIN agendamiento a ON a.id_agendamiento = v.id_agendamiento
           JOIN asistencias_mecanicos am
             ON am.id_mecanico = a.id_mecanico
            AND am.fecha = DATE(v.fecha_venta)
           JOIN detalle_venta dv
             ON dv.id_venta = v.id_venta
            AND dv.id_repuesto IS NULL
          WHERE v.estado <> 'cancelada'
            AND v.fecha_venta >= ?
            AND v.fecha_venta < DATE_ADD(?, INTERVAL 1 DAY)
          GROUP BY a.id_mecanico, v.id_venta, DATE(v.fecha_venta)
       ) l ON l.id_mecanico = m.id_mecanico
      GROUP BY m.id_mecanico, u.nombre, u.apellido
      ORDER BY total_liquidado DESC, u.nombre ASC, u.apellido ASC`,
    [desde, hasta]
  );

  const mecanicos = rows.map((row) => ({
    id_mecanico: Number(row.id_mecanico),
    nombre: [row.nombre, row.apellido].filter(Boolean).join(' '),
    cantidad_liquidaciones: Number(row.cantidad_liquidaciones),
    total_liquidado: Number(row.total_liquidado),
    ultima_fecha: row.ultima_fecha,
  }));

  return {
    desde,
    hasta,
    total_liquidaciones: mecanicos.reduce(
      (total, mecanico) => total + mecanico.cantidad_liquidaciones,
      0
    ),
    total_liquidado: mecanicos.reduce(
      (total, mecanico) => total + mecanico.total_liquidado,
      0
    ),
    mecanicos,
  };
}

module.exports = { getResumen };
