const pool = require('../config/db');

// Modelo de la tabla `repuestos`: todas las queries están aquí, explícitas, sin abstracción genérica.

const TABLE = 'repuestos';
const PK = 'id_repuesto';

function invalid(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function conflict(message) {
  const error = new Error(message);
  error.status = 409;
  return error;
}

function getStockStatus(stock, stockMinimo) {
  if (stock <= 0) return 'agotado';
  if (stock <= stockMinimo) return 'bajo_stock';
  return 'disponible';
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

function associationExpression(columns, alias = 'r') {
  if (columns.length === 0) return 'FALSE';
  return columns.map(({ table_name, column_name }) =>
    `EXISTS (SELECT 1 FROM ${quoteIdentifier(table_name)} WHERE ${quoteIdentifier(column_name)} = ${alias}.${quoteIdentifier(PK)} LIMIT 1)`
  ).join(' OR ');
}

function validate(data) {
  const nombre = String(data.nombre || '').trim();
  const referencia = String(data.referencia || '').trim();
  const descripcion = String(data.descripcion || '').trim();
  const precioUnitario = Number(data.precio_unitario);
  const stock = Number(data.stock ?? 0);
  const stockMinimo = Number(data.stock_minimo ?? 0);
  if (descripcion.length > 500) throw invalid('La descripción no puede superar 500 caracteres.');
  const idMarca = data.id_marca_repuesto === '' || data.id_marca_repuesto == null
    ? null
    : Number(data.id_marca_repuesto);
  const estado = getStockStatus(stock, stockMinimo);

  if (!nombre || nombre.length > 150 || !/^[\p{L}\p{N}\s.'()/-]+$/u.test(nombre)) {
    throw invalid('El nombre del repuesto es obligatorio y debe tener un formato válido.');
  }
  if (referencia.length > 100) throw invalid('La referencia no puede superar 100 caracteres.');
  if (!Number.isFinite(precioUnitario) || precioUnitario < 0) {
    throw invalid('El precio unitario debe ser un número mayor o igual a cero.');
  }
  if (!Number.isInteger(stock) || stock < 0 || !Number.isInteger(stockMinimo) || stockMinimo < 0) {
    throw invalid('El stock y el stock mínimo deben ser números enteros no negativos.');
  }
  if (idMarca !== null && (!Number.isInteger(idMarca) || idMarca < 1)) {
    throw invalid('La marca seleccionada no es válida.');
  }
  if (!['disponible', 'bajo_stock', 'agotado'].includes(estado)) {
    throw invalid('El estado del repuesto no es válido.');
  }

  return {
    nombre,
    referencia: referencia || null,
    descripcion: descripcion || null,
    id_marca_repuesto: idMarca,
    precio_unitario: precioUnitario,
    stock,
    stock_minimo: stockMinimo,
    estado,
  };
}

async function getAll() {
  const columns = await getAssociationColumns();
  const [rows] = await pool.query(
    `SELECT r.*, (${associationExpression(columns)}) AS asociado FROM ${TABLE} r`
  );
  return rows;
}

async function getById(id) {
  const columns = await getAssociationColumns();
  const [rows] = await pool.query(
    `SELECT r.*, (${associationExpression(columns)}) AS asociado FROM ${TABLE} r WHERE r.${quoteIdentifier(PK)} = ?`,
    [id]
  );
  return rows[0] || null;
}

async function create(data) {
  const values = validate(data);
  if (values.id_marca_repuesto !== null) {
    const [brands] = await pool.query('SELECT id_marca_repuesto FROM marca_repuesto WHERE id_marca_repuesto = ?', [values.id_marca_repuesto]);
    if (brands.length === 0) throw invalid('La marca seleccionada no existe.');
  }
  const [result] = await pool.query(
    `INSERT INTO ${TABLE} (nombre, referencia, descripcion, id_marca_repuesto, precio_unitario, stock, stock_minimo, estado) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [values.nombre, values.referencia, values.descripcion, values.id_marca_repuesto, values.precio_unitario, values.stock, values.stock_minimo, values.estado]
  );
  return getById(result.insertId);
}

async function update(id, data) {
  const values = validate(data);
  if (values.id_marca_repuesto !== null) {
    const [brands] = await pool.query('SELECT id_marca_repuesto FROM marca_repuesto WHERE id_marca_repuesto = ?', [values.id_marca_repuesto]);
    if (brands.length === 0) throw invalid('La marca seleccionada no existe.');
  }
  await pool.query(
    `UPDATE ${TABLE} SET nombre = ?, referencia = ?, descripcion = ?, id_marca_repuesto = ?, precio_unitario = ?, stock = ?, stock_minimo = ?, estado = ? WHERE ${PK} = ?`,
    [values.nombre, values.referencia, values.descripcion, values.id_marca_repuesto, values.precio_unitario, values.stock, values.stock_minimo, values.estado, id]
  );
  return getById(id);
}

async function remove(id) {
  const existing = await getById(id);
  if (!existing) return null;
  if (existing.asociado) {
    throw conflict('No se puede eliminar este repuesto porque está asociado a otros registros.');
  }

  const [result] = await pool.query(`DELETE FROM ${TABLE} WHERE ${PK} = ?`, [id]);
  return result.affectedRows > 0;
}

module.exports = { getAll, getById, create, update, remove };
