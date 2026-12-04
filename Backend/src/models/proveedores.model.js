const pool = require('../config/db');
const { addNotification } = require('../services/notifications.service');

// Modelo de la tabla `proveedor`: todas las queries están aquí, explícitas, sin abstracción genérica.

const TABLE = 'proveedor';
const PK = 'id_proveedor';

async function getAll() {
  const [rows] = await pool.query(`SELECT * FROM ${TABLE}`);
  return rows;
}

async function getById(id) {
  const [rows] = await pool.query(`SELECT * FROM ${TABLE} WHERE ${PK} = ?`, [id]);
  return rows[0] || null;
}

async function create(data) {
  const { nombre_empresa, nombre_cliente, nit, telefono, email, direccion, estado } = data;
  const connection = await pool.getConnection();
  let supplierId;
  try {
    await connection.beginTransaction();
    const [result] = await connection.query(
      `INSERT INTO ${TABLE} (nombre_empresa, nombre_cliente, nit, telefono, email, direccion, estado) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [nombre_empresa, nombre_cliente, nit, telefono, email, direccion, estado]
    );
    supplierId = result.insertId;
    await addNotification(connection, {
      type: 'proveedores',
      recordId: supplierId,
      title: 'Nuevo proveedor registrado',
      message: `${nombre_empresa}${nit ? ` · NIT ${nit}` : ''}`,
      category: 'Administración',
    });
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  return getById(supplierId);
}

async function update(id, data) {
  const { nombre_empresa, nombre_cliente, nit, telefono, email, direccion, estado } = data;
  await pool.query(
    `UPDATE ${TABLE} SET nombre_empresa = ?, nombre_cliente = ?, nit = ?, telefono = ?, email = ?, direccion = ?, estado = ? WHERE ${PK} = ?`,
    [nombre_empresa, nombre_cliente, nit, telefono, email, direccion, estado, id]
  );
  return getById(id);
}

async function remove(id) {
  const [result] = await pool.query(`DELETE FROM ${TABLE} WHERE ${PK} = ?`, [id]);
  return result.affectedRows > 0;
}

module.exports = { getAll, getById, create, update, remove };
