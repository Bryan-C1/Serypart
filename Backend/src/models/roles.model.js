const pool = require('../config/db');
const {
  getFullPermissions,
  getRolePermissions,
  isAdministrator,
} = require('../utils/rolePermissions');

// Modelo de la tabla `roles`: todas las queries están aquí, explícitas, sin abstracción genérica.

const TABLE = 'roles';
const PK = 'id_rol';

function parseRole(row) {
  if (!row) return row;
  return {
    ...row,
    permisos: getRolePermissions(row.nombre, row.permisos),
  };
}

function getRoleData(data, existingRole) {
  const isAdmin = isAdministrator(existingRole?.nombre) || isAdministrator(data.nombre);
  return {
    ...data,
    nombre: isAdministrator(existingRole?.nombre) ? existingRole.nombre : data.nombre,
    permisos: isAdmin ? getFullPermissions() : (data.permisos || {}),
    estado: isAdmin ? 'activo' : (data.estado || 'activo'),
  };
}

async function getAll() {
  const [rows] = await pool.query(`SELECT * FROM ${TABLE}`);
  return rows.map(parseRole);
}

async function getById(id) {
  const [rows] = await pool.query(`SELECT * FROM ${TABLE} WHERE ${PK} = ?`, [id]);
  return parseRole(rows[0] || null);
}

async function create(data) {
  const { nombre, descripcion, permisos, estado } = getRoleData(data);
  const [result] = await pool.query(
    `INSERT INTO ${TABLE} (nombre, descripcion, permisos, estado) VALUES (?, ?, ?, ?)`,
    [nombre, descripcion, JSON.stringify(permisos || {}), estado || 'activo']
  );
  return getById(result.insertId);
}

async function update(id, data) {
  const existingRole = await getById(id);
  if (!existingRole) return null;
  const { nombre, descripcion, permisos, estado } = getRoleData(data, existingRole);
  await pool.query(
    `UPDATE ${TABLE} SET nombre = ?, descripcion = ?, permisos = ?, estado = ? WHERE ${PK} = ?`,
    [nombre, descripcion, JSON.stringify(permisos || {}), estado || 'activo', id]
  );
  return getById(id);
}

async function remove(id) {
  const [result] = await pool.query(`DELETE FROM ${TABLE} WHERE ${PK} = ?`, [id]);
  return result.affectedRows > 0;
}

module.exports = { getAll, getById, create, update, remove };
