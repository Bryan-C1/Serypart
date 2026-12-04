const pool = require('../config/db');
const {
  formatServiceDuration,
  getDurationMinutesFromInput,
} = require('../utils/service-duration');

// Modelo de la tabla `servicios`: todas las queries están aquí, explícitas, sin abstracción genérica.

const TABLE = 'servicios';
const PK = 'id_servicio';

function createValidationError(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

async function ensureHierarchyColumns(connection = pool) {
  const [parentColumns] = await connection.query(
    "SHOW COLUMNS FROM servicios LIKE 'id_servicio_padre'"
  );
  if (parentColumns.length === 0) {
    await connection.query(
      'ALTER TABLE servicios ADD COLUMN id_servicio_padre INT NULL AFTER id_servicio'
    );
  }

  const [codeColumns] = await connection.query(
    "SHOW COLUMNS FROM servicios LIKE 'codigo'"
  );
  if (codeColumns.length === 0) {
    await connection.query(
      'ALTER TABLE servicios ADD COLUMN codigo VARCHAR(32) NULL AFTER id_servicio_padre'
    );
  }

  await connection.query(
    'UPDATE servicios SET codigo = CAST(id_servicio AS CHAR) WHERE codigo IS NULL'
  );

  const [nullable] = await connection.query(
    "SHOW COLUMNS FROM servicios LIKE 'codigo'"
  );
  if (nullable[0]?.Null === 'YES') {
    await connection.query(
      'ALTER TABLE servicios MODIFY COLUMN codigo VARCHAR(32) NOT NULL'
    );
  }
}

async function getAll() {
  await ensureHierarchyColumns();
  const [rows] = await pool.query(
    `SELECT s.*, p.codigo AS codigo_padre
       FROM ${TABLE} s
       LEFT JOIN ${TABLE} p ON p.${PK} = s.id_servicio_padre
      ORDER BY s.${PK}`
  );
  return rows;
}

async function getById(id) {
  await ensureHierarchyColumns();
  const [rows] = await pool.query(
    `SELECT s.*, p.codigo AS codigo_padre
       FROM ${TABLE} s
       LEFT JOIN ${TABLE} p ON p.${PK} = s.id_servicio_padre
      WHERE s.${PK} = ?`,
    [id]
  );
  return rows[0] || null;
}

async function create(data) {
  await ensureHierarchyColumns();
  const {
    nombre, descripcion, precio, estado,
    id_tipo_vehiculo, foto,
  } = data;
  const duracionMinutos = getDurationMinutesFromInput(data);
  if (duracionMinutos === null) {
    throw createValidationError('La duración debe ser un valor válido entre 1 y 1440 minutos.');
  }
  const duracionEstimada = formatServiceDuration(duracionMinutos);
  const parentId = data.id_servicio_padre == null || data.id_servicio_padre === ''
    ? null
    : Number(data.id_servicio_padre);
  if (parentId !== null && (!Number.isSafeInteger(parentId) || parentId < 1)) {
    throw createValidationError('El servicio padre no es válido.');
  }

  const connection = await pool.getConnection();
  let lockAcquired = false;
  let serviceId;
  try {
    const [locks] = await connection.query(
      "SELECT GET_LOCK('serypart_servicios_codigo', 10) AS acquired"
    );
    lockAcquired = Number(locks[0]?.acquired) === 1;
    if (!lockAcquired) {
      const error = new Error('No se pudo reservar un código para el servicio. Intenta de nuevo.');
      error.status = 503;
      throw error;
    }

    let parentCode = null;
    if (parentId !== null) {
      const [parents] = await connection.query(
        `SELECT codigo FROM ${TABLE} WHERE ${PK} = ?`,
        [parentId]
      );
      if (parents.length === 0) throw createValidationError('El servicio padre no existe.');
      parentCode = parents[0].codigo;
      if (parentCode.split('.').length >= 3) {
        throw createValidationError('La jerarquía de servicios permite máximo 3 niveles.');
      }
    }

    const [siblings] = await connection.query(
      `SELECT codigo FROM ${TABLE}
        WHERE ${parentId === null ? 'id_servicio_padre IS NULL' : 'id_servicio_padre = ?'}`,
      parentId === null ? [] : [parentId]
    );
    if (parentId !== null && siblings.length >= 3) {
      throw createValidationError('Cada servicio puede tener máximo 3 subservicios.');
    }
    const lastSegment = (code) => Number(code.split('.').pop());
    const nextSegment = Math.max(0, ...siblings.map((service) => lastSegment(service.codigo))) + 1;
    const codigo = parentCode ? `${parentCode}.${nextSegment}` : String(nextSegment);

    const [result] = await connection.query(
      `INSERT INTO ${TABLE}
        (nombre, descripcion, precio, duracion_estimada, duracion_minutos, estado, id_tipo_vehiculo, foto, id_servicio_padre, codigo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        nombre, descripcion, precio, duracionEstimada, duracionMinutos, estado,
        id_tipo_vehiculo, foto, parentId, codigo,
      ]
    );
    serviceId = result.insertId;
  } finally {
    try {
      if (lockAcquired) {
        await connection.query("SELECT RELEASE_LOCK('serypart_servicios_codigo')");
      }
    } finally {
      connection.release();
    }
  }

  return getById(serviceId);
}

async function assertServiceHasNoAssociations(connection, id) {
  const [rows] = await connection.query(
    `SELECT
       EXISTS (SELECT 1 FROM agendamiento WHERE id_servicio = ?) OR
       EXISTS (SELECT 1 FROM detalle_agendamiento WHERE id_servicio = ?) OR
       EXISTS (SELECT 1 FROM detalle_venta WHERE id_servicio = ?) OR
       EXISTS (SELECT 1 FROM trabajos_mecanicos WHERE id_servicio = ?) OR
       EXISTS (SELECT 1 FROM ${TABLE} WHERE id_servicio_padre = ?) AS tiene_asociaciones`,
    [id, id, id, id, id]
  );
  if (rows[0].tiene_asociaciones) {
    const error = new Error('No se puede eliminar un servicio que tiene citas, ventas, trabajos de mecánicos o subservicios asociados.');
    error.status = 409;
    throw error;
  }
}

async function update(id, data) {
  const { nombre, descripcion, precio, estado, id_tipo_vehiculo, foto } = data;
  const hasDurationInput = [data.duracion_minutos, data.duracion_estimada]
    .some((value) => value != null && String(value).trim() !== '');
  const values = [nombre, descripcion, precio];
  let durationColumns = '';
  if (hasDurationInput) {
    const duracionMinutos = getDurationMinutesFromInput(data);
    if (duracionMinutos === null) {
      throw createValidationError('La duración debe ser un valor válido entre 1 y 1440 minutos.');
    }
    durationColumns = ', duracion_estimada = ?, duracion_minutos = ?';
    values.push(formatServiceDuration(duracionMinutos), duracionMinutos);
  }
  values.push(estado, id_tipo_vehiculo, foto, id);
  await pool.query(
    `UPDATE ${TABLE} SET nombre = ?, descripcion = ?, precio = ?${durationColumns}, estado = ?, id_tipo_vehiculo = ?, foto = ? WHERE ${PK} = ?`,
    values
  );
  return getById(id);
}

async function remove(id) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existingRows] = await connection.query(
      `SELECT ${PK} FROM ${TABLE} WHERE ${PK} = ? FOR UPDATE`,
      [id]
    );
    if (existingRows.length === 0) {
      await connection.rollback();
      return false;
    }

    await assertServiceHasNoAssociations(connection, id);
    const [result] = await connection.query(`DELETE FROM ${TABLE} WHERE ${PK} = ?`, [id]);
    await connection.commit();
    return result.affectedRows > 0;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = { getAll, getById, create, update, remove };
