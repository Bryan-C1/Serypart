const pool = require('../config/db');
const { adjustRepuestoStock } = require('../utils/repuestos-stock');

const TABLE = 'compra';
const PK = 'id_compra';
const VALID_STATES = new Set(['pendiente', 'en_transito', 'recibida', 'cancelada']);

function invalid(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function formatDate(value) {
  return value instanceof Date ? value.toISOString().slice(0, 10) : String(value || '').slice(0, 10);
}

function isValidDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  if (year < 1000 || month < 1 || month > 12 || day < 1) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

function normalizePurchase(data) {
  const idProveedor = Number(data.id_proveedor);
  const fechaCompra = String(data.fecha_compra || '').slice(0, 10);
  const estado = String(data.estado || 'pendiente');
  if (!Number.isInteger(idProveedor) || idProveedor < 1) {
    throw invalid('Selecciona un proveedor válido.');
  }
  if (!isValidDate(fechaCompra)) {
    throw invalid('Ingresa una fecha de compra válida.');
  }
  if (!VALID_STATES.has(estado)) throw invalid('El estado de la compra no es válido.');
  if (!Array.isArray(data.items) || data.items.length === 0) {
    throw invalid('Agrega al menos un repuesto a la compra.');
  }

  const seen = new Set();
  const items = data.items.map((item) => {
    const idRepuesto = Number(item.id_repuesto);
    const cantidad = Number(item.cantidad);
    const precioRaw = item.precio_unitario ?? item.costo_unitario;
    const precioUnitario = Number(precioRaw);
    if (!Number.isInteger(idRepuesto) || idRepuesto < 1
      || !Number.isInteger(cantidad) || cantidad < 1
      || String(precioRaw ?? '').trim() === ''
      || !Number.isFinite(precioUnitario) || precioUnitario < 0) {
      throw invalid('Cada repuesto debe tener identificador, cantidad y precio válidos.');
    }
    if (seen.has(idRepuesto)) throw invalid('No agregues el mismo repuesto más de una vez.');
    seen.add(idRepuesto);
    return { id_repuesto: idRepuesto, cantidad, precio_unitario: precioUnitario };
  });

  const total = Math.round(items.reduce((sum, item) => sum + item.cantidad * item.precio_unitario, 0) * 100) / 100;
  return { id_proveedor: idProveedor, fecha_compra: fechaCompra, estado, items, total };
}

function mapPurchaseRows(rows) {
  const purchases = new Map();
  for (const row of rows) {
    let purchase = purchases.get(row.id_compra);
    if (!purchase) {
      purchase = {
        id_compra: Number(row.id_compra),
        id_proveedor: Number(row.id_proveedor),
        nombre_proveedor: row.nombre_proveedor || '',
        fecha_compra: formatDate(row.fecha_compra),
        total: Number(row.total),
        estado: row.estado,
        items: [],
      };
      purchases.set(row.id_compra, purchase);
    }
    if (row.id_detalle_compra !== null) {
      purchase.items.push({
        id_detalle_compra: Number(row.id_detalle_compra),
        id_repuesto: Number(row.id_repuesto),
        nombre: row.nombre_repuesto || '',
        cantidad: Number(row.cantidad),
        precio_unitario: Number(row.precio_unitario),
        costo_unitario: Number(row.precio_unitario),
        subtotal: Number(row.subtotal),
      });
    }
  }
  return [...purchases.values()];
}

async function getPurchases(connection, id) {
  const idFilter = id == null ? '' : `WHERE c.${PK} = ?`;
  const [rows] = await connection.query(
    `SELECT c.*, p.nombre_empresa AS nombre_proveedor,
            dc.id_detalle_compra, dc.id_repuesto, dc.cantidad,
            dc.precio_unitario, dc.subtotal, r.nombre AS nombre_repuesto
       FROM ${TABLE} c
       LEFT JOIN proveedor p ON p.id_proveedor = c.id_proveedor
       LEFT JOIN detalle_compra dc ON dc.id_compra = c.${PK}
       LEFT JOIN repuestos r ON r.id_repuesto = dc.id_repuesto
       ${idFilter}
      ORDER BY c.fecha_compra DESC, c.${PK} DESC, dc.id_detalle_compra`,
    id == null ? [] : [id]
  );
  return mapPurchaseRows(rows);
}

async function getAll() {
  return getPurchases(pool);
}

async function getById(id) {
  const purchases = await getPurchases(pool, id);
  return purchases[0] || null;
}

async function lockRelatedRows(connection, purchase) {
  const [suppliers] = await connection.query(
    'SELECT id_proveedor FROM proveedor WHERE id_proveedor = ? FOR UPDATE',
    [purchase.id_proveedor]
  );
  if (suppliers.length === 0) throw invalid('El proveedor seleccionado no existe.');

  const ids = purchase.items.map((item) => item.id_repuesto).sort((a, b) => a - b);
  const placeholders = ids.map(() => '?').join(', ');
  const [parts] = await connection.query(
    `SELECT id_repuesto FROM repuestos WHERE id_repuesto IN (${placeholders}) ORDER BY id_repuesto FOR UPDATE`,
    ids
  );
  if (parts.length !== ids.length) throw invalid('Uno o más repuestos seleccionados no existen.');
}

async function replaceItems(connection, purchaseId, items) {
  await connection.query('DELETE FROM detalle_compra WHERE id_compra = ?', [purchaseId]);
  for (const item of items) {
    const subtotal = Math.round(item.cantidad * item.precio_unitario * 100) / 100;
    await connection.query(
      'INSERT INTO detalle_compra (id_compra, id_repuesto, cantidad, precio_unitario, subtotal) VALUES (?, ?, ?, ?, ?)',
      [purchaseId, item.id_repuesto, item.cantidad, item.precio_unitario, subtotal]
    );
  }
}

async function applyStockChanges(connection, oldItems, oldState, newItems, newState) {
  const deltas = new Map();
  if (oldState === 'recibida') {
    for (const item of oldItems) deltas.set(item.id_repuesto, (deltas.get(item.id_repuesto) || 0) - item.cantidad);
  }
  if (newState === 'recibida') {
    for (const item of newItems) deltas.set(item.id_repuesto, (deltas.get(item.id_repuesto) || 0) + item.cantidad);
  }

  for (const [idRepuesto, delta] of [...deltas].sort(([a], [b]) => a - b)) {
    if (delta === 0) continue;
    const updated = await adjustRepuestoStock(connection, idRepuesto, delta);
    if (!updated) {
      throw invalid(`No es posible anular la compra: el stock del repuesto ${idRepuesto} quedaría negativo.`, 409);
    }
  }
}

async function create(data) {
  const purchase = normalizePurchase(data);
  const connection = await pool.getConnection();
  let purchaseId;
  try {
    await connection.beginTransaction();
    await lockRelatedRows(connection, purchase);
    const [result] = await connection.query(
      `INSERT INTO ${TABLE} (id_proveedor, fecha_compra, total, estado) VALUES (?, ?, ?, ?)`,
      [purchase.id_proveedor, purchase.fecha_compra, purchase.total, purchase.estado]
    );
    purchaseId = result.insertId;
    await replaceItems(connection, purchaseId, purchase.items);
    await applyStockChanges(connection, [], 'pendiente', purchase.items, purchase.estado);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  return getById(purchaseId);
}

async function update(id, data) {
  const purchase = normalizePurchase(data);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existingRows] = await connection.query(
      `SELECT id_compra, estado FROM ${TABLE} WHERE ${PK} = ? FOR UPDATE`,
      [id]
    );
    if (existingRows.length === 0) {
      await connection.rollback();
      return null;
    }
    if (existingRows[0].estado === 'recibida') {
      await connection.rollback();
      throw invalid('Una compra recibida no se puede editar ni cambiar de estado.', 409);
    }
    const [oldItemRows] = await connection.query(
      'SELECT id_repuesto, cantidad FROM detalle_compra WHERE id_compra = ? ORDER BY id_repuesto FOR UPDATE',
      [id]
    );
    const oldItems = oldItemRows.map((item) => ({
      id_repuesto: Number(item.id_repuesto),
      cantidad: Number(item.cantidad),
    }));
    await lockRelatedRows(connection, purchase);
    await applyStockChanges(connection, oldItems, existingRows[0].estado, purchase.items, purchase.estado);
    await connection.query(
      `UPDATE ${TABLE} SET id_proveedor = ?, fecha_compra = ?, total = ?, estado = ? WHERE ${PK} = ?`,
      [purchase.id_proveedor, purchase.fecha_compra, purchase.total, purchase.estado, id]
    );
    await replaceItems(connection, id, purchase.items);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  return getById(id);
}

async function remove(id) {
  const purchase = await getById(id);
  if (!purchase) return false;
  await update(id, { ...purchase, estado: 'cancelada' });
  return true;
}

module.exports = { getAll, getById, create, update, remove };
