SET @new_cliente_id = (SELECT COALESCE(MAX(id_cliente), 0) + 1 FROM clientes);

START TRANSACTION;
UPDATE agendamiento SET id_cliente = @new_cliente_id WHERE id_cliente = 0;
UPDATE cliente_cascade_states SET id_cliente = @new_cliente_id WHERE id_cliente = 0;
UPDATE vehiculos SET id_cliente = @new_cliente_id WHERE id_cliente = 0;
UPDATE venta SET id_cliente = @new_cliente_id WHERE id_cliente = 0;
SET @legacy_orders_update = IF(
  EXISTS (
    SELECT 1
      FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'orden_servicio'
       AND COLUMN_NAME = 'id_cliente'
  ),
  'UPDATE orden_servicio SET id_cliente = @new_cliente_id WHERE id_cliente = 0',
  'SELECT 1'
);
PREPARE update_legacy_orders FROM @legacy_orders_update;
EXECUTE update_legacy_orders;
DEALLOCATE PREPARE update_legacy_orders;
UPDATE clientes SET id_cliente = @new_cliente_id WHERE id_cliente = 0;
COMMIT;

ALTER TABLE clientes
  MODIFY COLUMN id_cliente INT NOT NULL AUTO_INCREMENT;
