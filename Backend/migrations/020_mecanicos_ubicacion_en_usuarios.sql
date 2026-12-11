ALTER TABLE usuarios
  ADD COLUMN IF NOT EXISTS municipio VARCHAR(100) NULL,
  ADD COLUMN IF NOT EXISTS departamento VARCHAR(100) NULL,
  ADD COLUMN IF NOT EXISTS region_antioquia VARCHAR(100) NULL;

SET @mechanic_city_exists = (
  SELECT COUNT(*)
    FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE()
     AND TABLE_NAME = 'mecanicos'
     AND COLUMN_NAME = 'ciudad'
);

SET @copy_city = IF(
  @mechanic_city_exists > 0,
  'UPDATE usuarios u JOIN mecanicos m ON m.id_usuario = u.id_usuario SET u.municipio = m.ciudad WHERE COALESCE(CHAR_LENGTH(u.municipio), 0) = 0',
  'SELECT 1'
);
PREPARE copy_city_stmt FROM @copy_city;
EXECUTE copy_city_stmt;
DEALLOCATE PREPARE copy_city_stmt;

SET @drop_city = IF(
  @mechanic_city_exists > 0,
  'ALTER TABLE mecanicos DROP COLUMN ciudad',
  'SELECT 1'
);
PREPARE drop_city_stmt FROM @drop_city;
EXECUTE drop_city_stmt;
DEALLOCATE PREPARE drop_city_stmt;

SET @mechanic_region_exists = (
  SELECT COUNT(*)
    FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE()
     AND TABLE_NAME = 'mecanicos'
     AND COLUMN_NAME = 'region_antioquia'
);

SET @copy_region = IF(
  @mechanic_region_exists > 0,
  'UPDATE usuarios u JOIN mecanicos m ON m.id_usuario = u.id_usuario SET u.region_antioquia = m.region_antioquia WHERE COALESCE(CHAR_LENGTH(u.region_antioquia), 0) = 0',
  'SELECT 1'
);
PREPARE copy_region_stmt FROM @copy_region;
EXECUTE copy_region_stmt;
DEALLOCATE PREPARE copy_region_stmt;

SET @drop_region = IF(
  @mechanic_region_exists > 0,
  'ALTER TABLE mecanicos DROP COLUMN region_antioquia',
  'SELECT 1'
);
PREPARE drop_region_stmt FROM @drop_region;
EXECUTE drop_region_stmt;
DEALLOCATE PREPARE drop_region_stmt;
