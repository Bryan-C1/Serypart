ALTER TABLE agendamiento
  DROP INDEX uq_agendamiento_mecanico_ocupado,
  DROP COLUMN id_mecanico_ocupado,
  ADD KEY idx_agendamiento_mecanico_fecha_estado (id_mecanico, fecha_cita, estado);
