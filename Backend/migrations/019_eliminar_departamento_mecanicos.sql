ALTER TABLE usuarios
  ADD COLUMN IF NOT EXISTS departamento VARCHAR(100) NULL;

SET @mechanic_department_exists = (
  SELECT COUNT(*)
    FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE()
     AND TABLE_NAME = 'mecanicos'
     AND COLUMN_NAME = 'departamento'
);

SET @copy_department = IF(
  @mechanic_department_exists > 0,
  'UPDATE usuarios u JOIN mecanicos m ON m.id_usuario = u.id_usuario SET u.departamento = m.departamento WHERE u.departamento IS NULL',
  'SELECT 1'
);
PREPARE copy_department_stmt FROM @copy_department;
EXECUTE copy_department_stmt;
DEALLOCATE PREPARE copy_department_stmt;

SET @drop_department = IF(
  @mechanic_department_exists > 0,
  'ALTER TABLE mecanicos DROP COLUMN departamento',
  'SELECT 1'
);
PREPARE drop_department_stmt FROM @drop_department;
EXECUTE drop_department_stmt;
DEALLOCATE PREPARE drop_department_stmt;
