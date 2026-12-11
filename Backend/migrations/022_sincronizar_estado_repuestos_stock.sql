UPDATE repuestos
   SET estado = CASE
     WHEN COALESCE(stock, 0) <= 0 THEN 'agotado'
     WHEN COALESCE(stock, 0) <= COALESCE(stock_minimo, 0) THEN 'bajo_stock'
     ELSE 'disponible'
   END;
