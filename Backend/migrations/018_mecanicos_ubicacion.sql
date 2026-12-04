ALTER TABLE mecanicos
  ADD COLUMN departamento VARCHAR(100) NOT NULL DEFAULT 'Antioquia' AFTER turno,
  ADD COLUMN ciudad VARCHAR(100) NOT NULL DEFAULT 'Medellín' AFTER departamento,
  ADD COLUMN region_antioquia VARCHAR(100) NULL DEFAULT 'Valle de Aburrá' AFTER ciudad;
