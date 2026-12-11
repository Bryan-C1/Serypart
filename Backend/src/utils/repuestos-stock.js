async function adjustRepuestoStock(connection, idRepuesto, delta) {
  const [result] = await connection.query(
    `UPDATE repuestos
        SET estado = CASE
          WHEN COALESCE(stock, 0) + ? <= 0 THEN 'agotado'
          WHEN COALESCE(stock, 0) + ? <= COALESCE(stock_minimo, 0) THEN 'bajo_stock'
          ELSE 'disponible'
        END,
        stock = COALESCE(stock, 0) + ?
      WHERE id_repuesto = ? AND COALESCE(stock, 0) + ? >= 0`,
    [delta, delta, delta, idRepuesto, delta]
  );
  return result.affectedRows > 0;
}

module.exports = { adjustRepuestoStock };
