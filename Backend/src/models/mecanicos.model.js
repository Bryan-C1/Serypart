const pool = require('../config/db');
const { getEmailValidation } = require('./mecanicos-email-validation');

const TABLE = 'mecanicos';
const PK = 'id_mecanico';
const MECHANIC_FIELDS = `m.${PK}, m.id_usuario, m.especialidad, m.turno,
                         m.departamento, m.ciudad, m.region_antioquia,
                         u.nombre, u.apellido, u.tipo_documento, u.numero_documento,
                         u.direccion, u.municipio, u.departamento AS departamento_usuario,
                         u.email, u.telefono, u.estado`;

async function ensureLocationColumns(connection = pool) {
  for (const column of ['municipio', 'departamento']) {
    const [columns] = await connection.query('SHOW COLUMNS FROM usuarios LIKE ?', [column]);
    if (columns.length === 0) {
      await connection.query(`ALTER TABLE usuarios ADD COLUMN ${column} VARCHAR(100) NULL`);
    }
  }
}

function validationError(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function validate(data) {
  const nombre = String(data.nombre || '').trim();
  const apellido = String(data.apellido || '').trim();
  const email = String(data.email ?? '');
  const telefono = String(data.telefono || '').trim();
  const direccion = String(data.direccion || '').trim();
  const tipoDocumento = String(data.tipo_documento || '').trim();
  const numeroDocumento = String(data.numero_documento || '').trim();
  if (!nombre) throw validationError('El nombre del mecánico es obligatorio.');
  if (!apellido) throw validationError('El apellido del mecánico es obligatorio.');
  if (nombre.length < 2 || nombre.length > 30 || apellido.length < 2 || apellido.length > 30) {
    throw validationError('El nombre y apellido deben tener máximo 30 caracteres.');
  }
  const emailValidation = getEmailValidation(email);
  if (!emailValidation.valid) {
    throw validationError(emailValidation.message);
  }
  if (!/^[0-9]{7,10}$/.test(telefono)) {
    throw validationError('El teléfono debe contener entre 7 y 10 dígitos.');
  }
  if (direccion.length < 5 || direccion.length > 255) {
    throw validationError('La dirección debe tener entre 5 y 255 caracteres.');
  }
  if (!['CC', 'CE', 'NIT', 'Pasaporte'].includes(tipoDocumento)) {
    throw validationError('El tipo de documento no es válido.');
  }
  if (tipoDocumento === 'CC' && !/^[0-9]{3,10}$/.test(numeroDocumento)) {
    throw validationError('La cédula de ciudadanía debe contener entre 3 y 10 dígitos.');
  }
  if (tipoDocumento === 'CE' && !/^[0-9]{4,7}$/.test(numeroDocumento)) {
    throw validationError('La cédula de extranjería debe contener entre 4 y 7 dígitos.');
  }
  if (tipoDocumento === 'NIT' && !/^(?:[0-9]{9}|[0-9]{10}|[0-9]{9}-[0-9]|[0-9]{10}-[0-9]|[0-9]{3}\.[0-9]{3}\.[0-9]{3}(?:-[0-9])?)$/.test(numeroDocumento)) {
    throw validationError('El NIT debe tener 9 o 10 dígitos, con opcional dígito de verificación.');
  }
  if (tipoDocumento === 'Pasaporte' && !/^[A-Za-z0-9]{6,9}$/.test(numeroDocumento)) {
    throw validationError('El pasaporte debe contener entre 6 y 9 caracteres alfanuméricos.');
  }
  const estados = ['activo', 'inactivo', 'vacaciones', 'anulado'];
  if (data.estado && !estados.includes(data.estado)) {
    throw validationError('El estado del mecánico no es válido.');
  }
  if (data.turno && !['Mañana', 'Tarde', 'Completo'].includes(data.turno)) {
    throw validationError('El turno del mecánico no es válido.');
  }
}

function normalizeDocument(value) {
  if (value == null || value === '') return null;
  return String(value).trim();
}

function handleDuplicate(error) {
  if (error.code !== 'ER_DUP_ENTRY') throw error;
  const conflict = new Error('Ya existe un usuario con ese correo o identificador.');
  conflict.status = 409;
  throw conflict;
}

async function getAll() {
  await ensureLocationColumns();
  const [rows] = await pool.query(
    `SELECT ${MECHANIC_FIELDS}
       FROM ${TABLE} m
       JOIN usuarios u ON u.id_usuario = m.id_usuario
      ORDER BY u.nombre, u.apellido`
  );
  return rows;
}

async function getById(id) {
  await ensureLocationColumns();
  const [rows] = await pool.query(
    `SELECT ${MECHANIC_FIELDS}
       FROM ${TABLE} m
       JOIN usuarios u ON u.id_usuario = m.id_usuario
      WHERE m.${PK} = ?`,
    [id]
  );
  return rows[0] || null;
}

async function getMechanicRole(connection) {
  const [roles] = await connection.query(
    `SELECT id_rol
       FROM roles
      WHERE LOWER(TRIM(nombre)) IN ('mecanico', 'mecanicos')
        AND (estado IS NULL OR LOWER(estado) = 'activo')
      ORDER BY CASE WHEN LOWER(TRIM(nombre)) = 'mecanico' THEN 0 ELSE 1 END
      LIMIT 1`
  );
  if (roles.length === 0) {
    const error = new Error('No está configurado un rol activo de Mecánico en el módulo de roles.');
    error.status = 409;
    throw error;
  }
  return roles[0].id_rol;
}

async function create(data) {
  validate(data);
  await ensureLocationColumns();
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const idRol = await getMechanicRole(connection);
    const [userResult] = await connection.query(
      `INSERT INTO usuarios
        (nombre, apellido, numero_documento, tipo_documento, fecha_registro, email,
         contraseña, telefono, estado, id_rol, direccion, municipio, departamento)
       VALUES (?, ?, ?, ?, CURDATE(), ?, NULL, ?, 'activo', ?, ?, ?, ?)`,
      [
        String(data.nombre).trim(), data.apellido || '', normalizeDocument(data.numero_documento),
        data.tipo_documento || 'CC', String(data.email).trim(),
        data.telefono || '', idRol, data.direccion || '', data.municipio || data.ciudad || null, data.departamento || null,
      ]
    );
    const userId = userResult.insertId;
    const [mechanicIds] = await connection.query(
      `SELECT COALESCE(MAX(${PK}), 0) + 1 AS next_id FROM ${TABLE}`
    );
    const mechanicId = mechanicIds[0].next_id;
    const departamento = String(data.departamento || 'Antioquia').trim();
    await connection.query(
      `INSERT INTO ${TABLE}
        (${PK}, id_usuario, especialidad, turno, departamento, ciudad, region_antioquia)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        mechanicId, userId, data.especialidad || 'General', data.turno || 'Completo',
        departamento, String(data.ciudad || (departamento === 'Antioquia' ? 'Medellín' : '')).trim(),
        departamento === 'Antioquia' ? data.region_antioquia || 'Valle de Aburrá' : null,
      ]
    );
    await connection.commit();
    return getById(mechanicId);
  } catch (error) {
    await connection.rollback();
    handleDuplicate(error);
  } finally {
    connection.release();
  }
}

async function update(id, data) {
  validate(data);
  await ensureLocationColumns();
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [mechanics] = await connection.query(
      `SELECT id_usuario FROM ${TABLE} WHERE ${PK} = ? FOR UPDATE`,
      [id]
    );
    if (mechanics.length === 0) {
      await connection.rollback();
      return null;
    }

    const userId = mechanics[0].id_usuario;
    const userFields = [
      'nombre = ?', 'apellido = ?', 'numero_documento = ?', 'tipo_documento = ?',
      'email = ?', 'telefono = ?', 'estado = ?', 'direccion = ?', 'municipio = ?', 'departamento = ?',
    ];
    const userValues = [
      String(data.nombre).trim(), data.apellido || '', normalizeDocument(data.numero_documento),
      data.tipo_documento || 'CC', String(data.email).trim(), data.telefono || '',
      data.estado || 'activo', data.direccion || '', data.municipio || data.ciudad || null, data.departamento || null,
    ];
    await connection.query(
      `UPDATE usuarios SET ${userFields.join(', ')} WHERE id_usuario = ?`,
      [...userValues, userId]
    );
    const departamento = String(data.departamento || 'Antioquia').trim();
    const mechanicFields = [
      'especialidad = ?', 'turno = ?', 'departamento = ?', 'ciudad = ?', 'region_antioquia = ?',
    ];
    const mechanicValues = [
      data.especialidad || 'General', data.turno || 'Completo', departamento,
      String(data.ciudad || (departamento === 'Antioquia' ? 'Medellín' : '')).trim(),
      departamento === 'Antioquia' ? data.region_antioquia || 'Valle de Aburrá' : null,
    ];
    await connection.query(
      `UPDATE ${TABLE} SET ${mechanicFields.join(', ')} WHERE ${PK} = ?`,
      [...mechanicValues, id]
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    handleDuplicate(error);
  } finally {
    connection.release();
  }
  return getById(id);
}

async function updateStatus(id, estado) {
  const allowedStatuses = ['activo', 'inactivo', 'vacaciones', 'anulado'];
  if (!allowedStatuses.includes(estado)) {
    throw validationError('El estado del mecánico no es válido.');
  }

  const [mechanics] = await pool.query(
    `SELECT id_usuario FROM ${TABLE} WHERE ${PK} = ?`,
    [id]
  );
  if (mechanics.length === 0) return null;

  await pool.query(
    'UPDATE usuarios SET estado = ? WHERE id_usuario = ?',
    [estado, mechanics[0].id_usuario]
  );
  return getById(id);
}

async function remove(id) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [mechanics] = await connection.query(
      `SELECT id_usuario FROM ${TABLE} WHERE ${PK} = ? FOR UPDATE`,
      [id]
    );
    if (mechanics.length === 0) {
      await connection.rollback();
      return false;
    }
    const userId = mechanics[0].id_usuario;
    const [associations] = await connection.query(
      `SELECT id FROM (
         SELECT id_horario AS id FROM horario WHERE id_usuario = ?
       UNION ALL
         SELECT id_agendamiento AS id FROM agendamiento WHERE id_mecanico = ?
       UNION ALL
         SELECT id_asistencia AS id FROM asistencias_mecanicos WHERE id_mecanico = ?
       UNION ALL
         SELECT id_trabajo AS id FROM trabajos_mecanicos WHERE id_mecanico = ?
       UNION ALL
         SELECT v.id_venta AS id
           FROM venta v
           JOIN agendamiento a ON a.id_agendamiento = v.id_agendamiento
          WHERE a.id_mecanico = ?
       ) AS mechanic_associations
       LIMIT 1`,
      [userId, id, id, id, id]
    );
    if (associations.length > 0) {
      await connection.query(
        "UPDATE usuarios SET estado = 'inactivo' WHERE id_usuario = ?",
        [userId]
      );
      await connection.commit();
      return { action: 'deactivated' };
    }
    await connection.query(`DELETE FROM ${TABLE} WHERE ${PK} = ?`, [id]);
    await connection.query("UPDATE usuarios SET estado = 'inactivo' WHERE id_usuario = ?", [userId]);
    await connection.commit();
    return { action: 'deleted' };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = { getAll, getById, create, update, updateStatus, remove };
