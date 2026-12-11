const pool = require('../config/db');

// Modelo de la tabla `proveedor`: todas las queries están aquí, explícitas, sin abstracción genérica.

const TABLE = 'proveedor';
const PK = 'id_proveedor';
const VALID_DOCUMENT_TYPES = new Set(['CC', 'CE', 'NIT', 'PPT', 'PASAPORTE']);
const VALID_PERSON_TYPES = new Set(['natural', 'juridica']);
const VALID_STATES = new Set(['activo', 'pendiente', 'inactivo', 'anulado']);

function invalid(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function validateDocumentNumber(documentType, value) {
  const type = String(documentType || '').trim().toUpperCase();
  const normalized = String(value || '').trim();

  if (!normalized) return;

  if (type === 'PASAPORTE') {
    if (!/^[A-Z0-9]+$/i.test(normalized)) {
      throw invalid('El pasaporte solo puede contener letras y números.');
    }
    return;
  }

  if (['CC', 'CE', 'TI', 'DNI', 'IDENTIDAD', 'TARJETA_DE_IDENTIDAD', 'NIT', 'PPT'].includes(type)) {
    if (!/^\d+$/.test(normalized)) {
      throw invalid('Este tipo de documento solo admite números.');
    }
    return;
  }

  if (!/^\d+$/.test(normalized)) {
    throw invalid('El número de identificación solo puede contener números para este tipo de documento.');
  }
}

function quoteIdentifier(identifier) {
  return `\`${String(identifier).replace(/`/g, '``')}\``;
}

async function getAssociationColumns() {
  const [rows] = await pool.query(
    `SELECT DISTINCT c.TABLE_NAME AS table_name, c.COLUMN_NAME AS column_name
       FROM information_schema.COLUMNS c
      WHERE c.TABLE_SCHEMA = DATABASE()
        AND c.TABLE_NAME <> ?
        AND (
          c.COLUMN_NAME = ?
          OR EXISTS (
            SELECT 1
              FROM information_schema.KEY_COLUMN_USAGE k
             WHERE k.TABLE_SCHEMA = c.TABLE_SCHEMA
               AND k.TABLE_NAME = c.TABLE_NAME
               AND k.COLUMN_NAME = c.COLUMN_NAME
               AND k.REFERENCED_TABLE_SCHEMA = DATABASE()
               AND k.REFERENCED_TABLE_NAME = ?
               AND k.REFERENCED_COLUMN_NAME = ?
          )
        )`,
    [TABLE, PK, TABLE, PK]
  );
  return rows;
}

function associationExpression(columns) {
  if (columns.length === 0) return 'FALSE';
  return columns.map(({ table_name, column_name }) =>
    `EXISTS (SELECT 1 FROM ${quoteIdentifier(table_name)} WHERE ${quoteIdentifier(column_name)} = r.${quoteIdentifier(PK)} LIMIT 1)`
  ).join(' OR ');
}

function validate(data, { requireIdentificationAndPhone = false } = {}) {
  const nombreEmpresa = String(data.nombre_empresa || '').trim();
  const nombreCliente = String(data.nombre_cliente || '').trim();
  const nit = String(data.nit || '').trim().toUpperCase();
  const telefono = String(data.telefono || '').trim();
  const email = String(data.email || '').trim();
  const direccion = String(data.direccion || '').trim();
  const notas = String(data.notas || '').trim();
  const tipoDocumento = String(data.tipo_documento || 'NIT').toUpperCase();
  const tipoPersona = String(data.tipo_persona || 'juridica').toLowerCase();
  const estado = String(data.estado || 'activo').toLowerCase();

  if (!nombreEmpresa || nombreEmpresa.length > 150) {
    throw invalid('El nombre o razón social es obligatorio y no puede superar 150 caracteres.');
  }
  if (requireIdentificationAndPhone && !nit) {
    throw invalid('El número de identificación es obligatorio.');
  }
  if (!VALID_DOCUMENT_TYPES.has(tipoDocumento)) throw invalid('El tipo de documento no es válido.');
  if (!VALID_PERSON_TYPES.has(tipoPersona)) throw invalid('El tipo de persona no es válido.');
  if (nit.length > 30) throw invalid('El número de identificación no puede superar 30 caracteres.');
  validateDocumentNumber(tipoDocumento, nit);
  if (nit && tipoDocumento === 'CC' && !/^\d{5,12}$/.test(nit)) {
    throw invalid('La cédula debe contener entre 5 y 12 dígitos.');
  }
  if (requireIdentificationAndPhone && !telefono) {
    throw invalid('El teléfono es obligatorio.');
  }
  if (telefono.length > 30 || (telefono && (!/^[0-9+()\s-]+$/.test(telefono) || telefono.replace(/\D/g, '').length < 7))) {
    throw invalid('Ingresa un teléfono válido con al menos 7 dígitos.');
  }
  if (email.length > 150 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    throw invalid('Ingresa un correo electrónico válido.');
  }
  if (!VALID_STATES.has(estado)) throw invalid('El estado del proveedor no es válido.');

  return {
    nombre_empresa: nombreEmpresa,
    nombre_cliente: nombreCliente || null,
    nit: nit || null,
    telefono: telefono || null,
    email: email || null,
    direccion: direccion || null,
    tipo_documento: tipoDocumento,
    tipo_persona: tipoPersona,
    notas: notas || null,
    estado,
  };
}

async function assertUniqueIdentification(data, id = null) {
  if (!data.nit) return;
  const [rows] = await pool.query(
    `SELECT ${PK} FROM ${TABLE} WHERE UPPER(TRIM(nit)) = ?${id == null ? '' : ` AND ${PK} <> ?`} LIMIT 1`,
    id == null ? [data.nit] : [data.nit, id]
  );
  if (rows.length > 0) throw invalid('Ya existe un proveedor con ese número de identificación.', 409);
}

async function getAll() {
  const columns = await getAssociationColumns();
  const [rows] = await pool.query(
    `SELECT r.*, (${associationExpression(columns)}) AS asociado,
            CASE WHEN r.estado = 'anulado' THEN 'inactivo' ELSE r.estado END AS estado_visible
       FROM ${TABLE} r`
  );
  return rows.map((row) => ({ ...row, estado: row.estado_visible, asociado: row.asociado }));
}

async function getById(id) {
  const columns = await getAssociationColumns();
  const [rows] = await pool.query(
    `SELECT r.*, (${associationExpression(columns)}) AS asociado,
            CASE WHEN r.estado = 'anulado' THEN 'inactivo' ELSE r.estado END AS estado_visible
       FROM ${TABLE} r WHERE r.${quoteIdentifier(PK)} = ?`,
    [id]
  );
  if (!rows[0]) return null;
  return { ...rows[0], estado: rows[0].estado_visible, asociado: rows[0].asociado };
}

async function create(data) {
  const values = validate(data, { requireIdentificationAndPhone: true });
  await assertUniqueIdentification(values);
  const [result] = await pool.query(
    `INSERT INTO ${TABLE} (nombre_empresa, nombre_cliente, nit, telefono, email, direccion, tipo_documento, tipo_persona, notas, estado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [values.nombre_empresa, values.nombre_cliente, values.nit, values.telefono, values.email, values.direccion, values.tipo_documento, values.tipo_persona, values.notas, values.estado]
  );
  return getById(result.insertId);
}

async function update(id, data) {
  const values = validate(data);
  await assertUniqueIdentification(values, id);
  await pool.query(
    `UPDATE ${TABLE} SET nombre_empresa = ?, nombre_cliente = ?, nit = ?, telefono = ?, email = ?, direccion = ?, tipo_documento = ?, tipo_persona = ?, notas = ?, estado = ? WHERE ${PK} = ?`,
    [values.nombre_empresa, values.nombre_cliente, values.nit, values.telefono, values.email, values.direccion, values.tipo_documento, values.tipo_persona, values.notas, values.estado, id]
  );
  return getById(id);
}

async function remove(id) {
  const existing = await getById(id);
  if (!existing) return null;
  if (existing.asociado) {
    throw invalid('No se puede eliminar este proveedor porque está asociado a otros registros. Puedes desactivarlo.', 409);
  }

  const [result] = await pool.query(`DELETE FROM ${TABLE} WHERE ${PK} = ?`, [id]);
  return result.affectedRows > 0;
}

module.exports = { getAll, getById, create, update, remove };
