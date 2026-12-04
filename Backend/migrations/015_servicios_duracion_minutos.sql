ALTER TABLE servicios
  ADD COLUMN duracion_minutos INT UNSIGNED NULL AFTER duracion_estimada;

UPDATE servicios
   SET duracion_minutos = CASE
     WHEN LOWER(TRIM(duracion_estimada)) REGEXP '^[0-9]+([.,][0-9]+)?[ ]+(minutos?|mins?|m)$'
       THEN ROUND(CAST(REPLACE(SUBSTRING_INDEX(TRIM(duracion_estimada), ' ', 1), ',', '.') AS DECIMAL(10, 2)))
     WHEN LOWER(TRIM(duracion_estimada)) REGEXP '^[0-9]+([.,][0-9]+)?[ ]+(h|hr|hrs|horas?)$'
       THEN ROUND(CAST(REPLACE(SUBSTRING_INDEX(TRIM(duracion_estimada), ' ', 1), ',', '.') AS DECIMAL(10, 2)) * 60)
     ELSE NULL
   END;
