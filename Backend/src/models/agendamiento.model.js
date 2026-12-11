const pool = require('../config/db');
const { addVehicleHistory } = require('../services/vehicle-history.service');
const { addNotification } = require('../services/notifications.service');
const { getServiceDurationMinutes } = require('../utils/service-duration');

// Modelo de la tabla `agendamiento`: todas las queries están aquí, explícitas, sin abstracción genérica.

const TABLE = 'agendamiento';
const PK = 'id_agendamiento';

function getCancellationReason(value) {
  const reason = typeof value === 'string' ? value.trim() : '';
  if (!reason) {
    const error = new Error('Debes registrar el motivo de anulación de la cita.');
    error.status = 400;
    throw error;
  }
  if (reason.length > 500) {
    const error = new Error('El motivo de anulación no puede superar los 500 caracteres.');
    error.status = 400;
    throw error;
  }
  return reason;
}

async function ensureClientRelationColumns(connection = pool) {
  const [columns] = await connection.query("SHOW COLUMNS FROM agendamiento LIKE 'id_cliente'");
  if (columns.length === 0) {
    await connection.query('ALTER TABLE agendamiento ADD COLUMN id_cliente INT NULL');
  }

  const [mechanicColumns] = await connection.query("SHOW COLUMNS FROM agendamiento LIKE 'id_mecanico'");
  if (mechanicColumns.length === 0) {
    await connection.query('ALTER TABLE agendamiento ADD COLUMN id_mecanico INT NULL');
  }
}

function getServiceIds(data) {
  const ids = (Array.isArray(data.servicios) ? data.servicios : [])
    .map((service) => Number(service.id_servicio ?? service.id))
    .filter((id) => Number.isInteger(id) && id > 0);
  if (ids.length > 0) return [...new Set(ids)];
  const legacyId = Number(data.id_servicio);
  return Number.isInteger(legacyId) && legacyId > 0 ? [legacyId] : [];
}

function getMechanicId(data, required = true) {
  if ((data.id_mecanico == null || data.id_mecanico === '') && !required) return null;
  const id = Number(data.id_mecanico);
  if (!Number.isInteger(id) || id <= 0) {
    const error = new Error('La cita debe tener un mecánico asignado.');
    error.status = 400;
    throw error;
  }
  return id;
}

function validationError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function getTimeMinutes(value) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/.exec(String(value || ''));
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function validateAppointmentDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw validationError('La fecha de la cita no es válida.');
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw validationError('La fecha de la cita no es válida.');
  }
}

async function getTotalServiceDuration(connection, serviceIds) {
  const placeholders = serviceIds.map(() => '?').join(', ');
  const [services] = await connection.query(
    `SELECT id_servicio, nombre, duracion_estimada, duracion_minutos
       FROM servicios
      WHERE id_servicio IN (${placeholders})`,
    serviceIds
  );
  if (services.length !== serviceIds.length) {
    throw validationError('Uno o más servicios de la cita ya no existen.');
  }

  let total = 0;
  for (const service of services) {
    const duration = getServiceDurationMinutes(service);
    if (duration === null) {
      throw validationError(
        `El servicio "${service.nombre}" debe tener una duración estimada válida (por ejemplo, "10 min") antes de agendar.`
      );
    }
    total += duration;
  }
  return total;
}

async function validateScheduleAvailability(
  connection,
  mechanicId,
  date,
  time,
  duration,
  excludedAppointmentId = null
) {
  validateAppointmentDate(date);
  const start = getTimeMinutes(time);
  if (start === null) throw validationError('La hora de la cita no es válida.');
  if (start + duration > 24 * 60) {
    throw validationError('Los servicios deben finalizar antes de la medianoche.');
  }

  const [mechanics] = await connection.query(
    `SELECT m.id_mecanico, u.estado
       FROM mecanicos m
       JOIN usuarios u ON u.id_usuario = m.id_usuario
      WHERE m.id_mecanico = ?
      FOR UPDATE`,
    [mechanicId]
  );
  if (mechanics.length === 0) throw validationError('El mecánico seleccionado no existe.');
  if (String(mechanics[0].estado || '').toLowerCase() !== 'activo') {
    throw validationError('Solo se pueden asignar mecánicos activos.', 409);
  }

  const [rows] = await connection.query(
    `SELECT a.id_agendamiento, TIME_FORMAT(a.hora_cita, '%H:%i') AS hora_cita,
            COALESCE(da.id_servicio, a.id_servicio) AS id_servicio,
            s.nombre AS servicio_nombre, s.duracion_estimada, s.duracion_minutos
       FROM agendamiento a
       LEFT JOIN detalle_agendamiento da ON da.id_agendamiento = a.id_agendamiento
       LEFT JOIN servicios s ON s.id_servicio = COALESCE(da.id_servicio, a.id_servicio)
      WHERE a.id_mecanico = ?
        AND a.fecha_cita = ?
        AND a.estado NOT IN ('completada', 'cancelada', 'anulada')
        AND (? IS NULL OR a.id_agendamiento <> ?)
      ORDER BY a.hora_cita, a.id_agendamiento
      FOR UPDATE`,
    [mechanicId, date, excludedAppointmentId, excludedAppointmentId]
  );

  const appointments = new Map();
  for (const row of rows) {
    let appointment = appointments.get(row.id_agendamiento);
    if (!appointment) {
      appointment = {
        id: row.id_agendamiento,
        start: getTimeMinutes(row.hora_cita),
        duration: 0,
        services: [],
        invalidDuration: false,
      };
      appointments.set(row.id_agendamiento, appointment);
    }
    const serviceDuration = getServiceDurationMinutes(row);
    if (!row.id_servicio || serviceDuration === null) {
      appointment.invalidDuration = true;
    } else {
      appointment.duration += serviceDuration;
      appointment.services.push(row.servicio_nombre);
    }
  }

  const end = start + duration;
  for (const appointment of appointments.values()) {
    if (appointment.invalidDuration || appointment.start === null
      || appointment.start + appointment.duration > 24 * 60) {
      throw validationError(
        `No se puede confirmar la disponibilidad: completa la duración de los servicios de la cita #${appointment.id}.`,
        409
      );
    }
    const appointmentEnd = appointment.start + appointment.duration;
    if (start < appointmentEnd && appointment.start < end) {
      throw validationError(
        `El mecánico ya tiene la cita #${appointment.id} (${appointment.services.join(', ')}) en ese horario.`,
        409
      );
    }
  }
}

async function validateAppointmentSchedule(
  connection,
  mechanicId,
  date,
  time,
  serviceIds,
  excludedAppointmentId = null
) {
  if (!serviceIds.length) throw validationError('La cita debe incluir al menos un servicio.');
  const duration = await getTotalServiceDuration(connection, serviceIds);
  await validateScheduleAvailability(
    connection, mechanicId, date, time, duration, excludedAppointmentId
  );
}

async function validateMechanicAttendance(connection, mechanicId, date, time) {
  const [rows] = await connection.query(
    `SELECT TIME_FORMAT(hora_inicio, '%H:%i') AS hora_inicio,
            TIME_FORMAT(hora_fin, '%H:%i') AS hora_fin
       FROM asistencias_mecanicos
      WHERE id_mecanico = ? AND fecha = ?`,
    [mechanicId, date]
  );
  if (rows.length === 0) {
    const error = new Error('El mecánico no tiene asistencia registrada para la fecha seleccionada.');
    error.status = 409;
    throw error;
  }
  const appointmentTime = String(time || '').slice(0, 5);
  if (appointmentTime < rows[0].hora_inicio || appointmentTime >= rows[0].hora_fin) {
    const error = new Error(
      `La hora de la cita debe estar dentro de la asistencia del mecánico (${rows[0].hora_inicio}–${rows[0].hora_fin}).`
    );
    error.status = 409;
    throw error;
  }
}

async function addAppointmentHistory(connection, appointmentId, vehicleId, date) {
  const [services] = await connection.query(
    `SELECT GROUP_CONCAT(s.nombre ORDER BY da.id_detalle_agendamiento SEPARATOR ', ') AS nombres
       FROM detalle_agendamiento da
       LEFT JOIN servicios s ON s.id_servicio = da.id_servicio
      WHERE da.id_agendamiento = ?`,
    [appointmentId]
  );
  const serviceNames = services[0]?.nombres || 'Servicio completado';
  const prefix = `Cita #${appointmentId}: `;
  await addVehicleHistory(
    connection,
    vehicleId,
    `Cita #${appointmentId}:`,
    `${prefix}${serviceNames}`,
    date
  );
}

async function syncTimeBasedStatuses() {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [clockRows] = await connection.query(
      "SELECT DATE_FORMAT(NOW(), '%Y-%m-%d %H:%i:%s') AS ahora"
    );
    const now = Date.parse(`${clockRows[0].ahora.replace(' ', 'T')}Z`);
    const [rows] = await connection.query(
      `SELECT a.id_agendamiento, a.estado, a.id_vehiculo,
              DATE_FORMAT(a.fecha_cita, '%Y-%m-%d') AS fecha_cita,
              DATE_FORMAT(TIMESTAMP(a.fecha_cita, a.hora_cita), '%Y-%m-%d %H:%i:%s') AS inicio_cita,
              COALESCE(da.id_servicio, a.id_servicio) AS id_servicio,
              s.duracion_estimada, s.duracion_minutos
         FROM ${TABLE} a
         LEFT JOIN detalle_agendamiento da ON da.id_agendamiento = a.id_agendamiento
         LEFT JOIN servicios s ON s.id_servicio = COALESCE(da.id_servicio, a.id_servicio)
        WHERE a.estado IN ('programada', 'en_proceso')
        ORDER BY a.id_agendamiento, da.id_detalle_agendamiento
        FOR UPDATE`
    );

    const appointments = new Map();
    for (const row of rows) {
      let appointment = appointments.get(row.id_agendamiento);
      if (!appointment) {
        appointment = {
          id: row.id_agendamiento,
          estado: row.estado,
          idVehiculo: row.id_vehiculo,
          fechaCita: row.fecha_cita,
          inicio: Date.parse(`${row.inicio_cita}Z`),
          durations: [],
        };
        appointments.set(row.id_agendamiento, appointment);
      }
      if (row.id_servicio != null) {
        appointment.durations.push(getServiceDurationMinutes(row));
      }
    }

    for (const appointment of appointments.values()) {
      if (!Number.isFinite(now) || !Number.isFinite(appointment.inicio) || appointment.inicio > now) continue;
      const durationIsValid = appointment.durations.length > 0
        && appointment.durations.every(Number.isInteger);
      const totalDuration = durationIsValid
        ? appointment.durations.reduce((total, duration) => total + duration, 0)
        : null;
      const nextState = totalDuration !== null
        && appointment.inicio + totalDuration * 60_000 <= now
        ? 'completada'
        : 'en_proceso';
      if (nextState === appointment.estado) continue;

      const [result] = await connection.query(
        `UPDATE ${TABLE} SET estado = ? WHERE ${PK} = ? AND estado = ?`,
        [nextState, appointment.id, appointment.estado]
      );
      if (result.affectedRows > 0 && nextState === 'completada') {
        await addAppointmentHistory(
          connection,
          appointment.id,
          appointment.idVehiculo,
          appointment.fechaCita
        );
      }
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function getServices(ids) {
  if (ids.length === 0) return [];
  const placeholders = ids.map(() => '?').join(', ');
  const [rows] = await pool.query(
    `SELECT da.id_agendamiento, da.id_servicio, s.nombre, s.descripcion, s.precio,
            s.duracion_estimada, s.duracion_minutos
       FROM detalle_agendamiento da
       LEFT JOIN servicios s ON s.id_servicio = da.id_servicio
      WHERE da.id_agendamiento IN (${placeholders})
      ORDER BY da.id_detalle_agendamiento`,
    ids
  );
  return rows;
}

async function withServices(rows) {
  const services = await getServices(rows.map((row) => row[PK]));
  const servicesByAppointment = new Map();
  services.forEach((service) => {
    const appointmentServices = servicesByAppointment.get(service.id_agendamiento) || [];
    appointmentServices.push({
      id: service.id_servicio,
      id_servicio: service.id_servicio,
      nombre: service.nombre,
      descripcion: service.descripcion,
      precio: service.precio,
      duracion_estimada: service.duracion_estimada,
      duracion_minutos: service.duracion_minutos,
    });
    servicesByAppointment.set(service.id_agendamiento, appointmentServices);
  });

  return rows.map((row) => {
    const appointmentServices = servicesByAppointment.get(row[PK]) || [];
    if (appointmentServices.length === 0 && row.id_servicio) {
      appointmentServices.push({
        id: row.id_servicio,
        id_servicio: row.id_servicio,
        nombre: row.servicio_nombre || null,
        duracion_estimada: row.servicio_duracion_estimada || null,
        duracion_minutos: row.servicio_duracion_minutos ?? null,
      });
    }
    const serviceDurations = appointmentServices.map((service) =>
      getServiceDurationMinutes(service)
    );
    return {
      ...row,
      id: row[PK],
      nombre_cliente: [row.cliente_nombre, row.cliente_apellido].filter(Boolean).join(' '),
      nombre_vehiculo: row.placa || '',
      servicios: appointmentServices,
      duracion_total_minutos: serviceDurations.length > 0 && serviceDurations.every(Number.isInteger)
        ? serviceDurations.reduce((total, duration) => total + duration, 0)
        : null,
    };
  });
}

async function getAll() {
  await syncTimeBasedStatuses();
  await ensureClientRelationColumns();
  const [rows] = await pool.query(
    `SELECT a.*, s.nombre AS servicio_nombre, s.duracion_estimada AS servicio_duracion_estimada,
            s.duracion_minutos AS servicio_duracion_minutos,
            c.nombre AS cliente_nombre,
            c.apellido AS cliente_apellido, v.placa
       FROM ${TABLE} a
       LEFT JOIN servicios s ON s.id_servicio = a.id_servicio
       LEFT JOIN clientes c ON c.id_cliente = a.id_cliente
       LEFT JOIN vehiculos v ON v.id_vehiculo = a.id_vehiculo
      ORDER BY a.fecha_cita, a.hora_cita`
  );
  return withServices(rows);
}

async function getByVehicleId(vehicleId) {
  await ensureClientRelationColumns();
  const [rows] = await pool.query(
    `SELECT a.*, s.nombre AS servicio_nombre, s.duracion_estimada AS servicio_duracion_estimada,
            s.duracion_minutos AS servicio_duracion_minutos,
            c.nombre AS cliente_nombre,
            c.apellido AS cliente_apellido, v.placa,
            um.nombre AS mecanico_nombre, um.apellido AS mecanico_apellido
       FROM ${TABLE} a
       LEFT JOIN servicios s ON s.id_servicio = a.id_servicio
       LEFT JOIN clientes c ON c.id_cliente = a.id_cliente
       LEFT JOIN vehiculos v ON v.id_vehiculo = a.id_vehiculo
       LEFT JOIN mecanicos m ON m.id_mecanico = a.id_mecanico
       LEFT JOIN usuarios um ON um.id_usuario = m.id_usuario
      WHERE a.id_vehiculo = ?
      ORDER BY a.fecha_cita DESC, a.hora_cita DESC, a.${PK} DESC`,
    [vehicleId]
  );
  return withServices(rows);
}

async function getById(id) {
  await ensureClientRelationColumns();
  const [rows] = await pool.query(
    `SELECT a.*, s.nombre AS servicio_nombre, s.duracion_estimada AS servicio_duracion_estimada,
            s.duracion_minutos AS servicio_duracion_minutos,
            c.nombre AS cliente_nombre,
            c.apellido AS cliente_apellido, v.placa
       FROM ${TABLE} a
       LEFT JOIN servicios s ON s.id_servicio = a.id_servicio
       LEFT JOIN clientes c ON c.id_cliente = a.id_cliente
       LEFT JOIN vehiculos v ON v.id_vehiculo = a.id_vehiculo
      WHERE a.${PK} = ?`,
    [id]
  );
  return (await withServices(rows))[0] || null;
}

async function create(data) {
  await ensureClientRelationColumns();
  const serviceIds = getServiceIds(data);
  const mechanicId = getMechanicId(data);
  const motivoAnulacion = data.estado === 'cancelada'
    ? getCancellationReason(data.motivo_anulacion)
    : null;
  if (serviceIds.length === 0) throw new Error('La cita debe incluir al menos un servicio.');

  const connection = await pool.getConnection();
  let appointmentId;
  try {
    await connection.beginTransaction();
    const [clients] = await connection.query('SELECT id_usuario FROM clientes WHERE id_cliente = ?', [data.id_cliente]);
    if (clients.length === 0) throw new Error('El cliente seleccionado no existe.');
    if (!['completada', 'cancelada'].includes(data.estado)) {
      await validateAppointmentSchedule(
        connection, mechanicId, data.fecha_cita, data.hora_cita, serviceIds
      );
      await validateMechanicAttendance(connection, mechanicId, data.fecha_cita, data.hora_cita);
    }
    const [result] = await connection.query(
      `INSERT INTO ${TABLE} (id_servicio, id_vehiculo, id_usuario, id_cliente, id_mecanico, fecha_cita, hora_cita, estado, motivo_anulacion, observaciones, fecha_registro) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [serviceIds[0], data.id_vehiculo, clients[0].id_usuario, data.id_cliente, mechanicId, data.fecha_cita, data.hora_cita, data.estado, motivoAnulacion, data.observaciones || '', data.fecha_registro]
    );
    appointmentId = result.insertId;
    for (const idServicio of serviceIds) {
      await connection.query(
        'INSERT INTO detalle_agendamiento (id_agendamiento, id_servicio) VALUES (?, ?)',
        [appointmentId, idServicio]
      );
    }
    if (data.estado === 'completada') {
      await addAppointmentHistory(connection, appointmentId, data.id_vehiculo, data.fecha_cita);
    }
    await addNotification(connection, {
      type: 'agendamiento',
      recordId: appointmentId,
      title: 'Nueva cita agendada',
      message: `Cita #${appointmentId} · ${data.fecha_cita} ${data.hora_cita}`,
      category: 'Taller',
    });
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_LOCK_DEADLOCK' || error.code === 'ER_LOCK_WAIT_TIMEOUT') {
      throw validationError('La disponibilidad del mecánico cambió mientras se guardaba la cita. Vuelve a intentarlo.', 409);
    }
    if (error.code === 'ER_DUP_ENTRY') {
      throw validationError('No se pudo asignar el mecánico por un conflicto de disponibilidad. Aplica la migración 014 y vuelve a intentarlo.', 409);
    }
    throw error;
  } finally {
    connection.release();
  }
  return getById(appointmentId);
}

async function update(id, data) {
  await ensureClientRelationColumns();
  const serviceIds = getServiceIds(data);
  const mechanicId = getMechanicId(data, false);
  if (serviceIds.length === 0) throw new Error('La cita debe incluir al menos un servicio.');

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existingAppointments] = await connection.query(
      `SELECT estado, motivo_anulacion, id_mecanico, DATE_FORMAT(fecha_cita, '%Y-%m-%d') AS fecha_cita,
              TIME_FORMAT(hora_cita, '%H:%i') AS hora_cita
         FROM ${TABLE} WHERE ${PK} = ? FOR UPDATE`,
      [id]
    );
    if (existingAppointments.length === 0) {
      await connection.rollback();
      return null;
    }
    const existingAppointment = existingAppointments[0];
    const motivoAnulacion = data.estado === 'cancelada' && existingAppointment.estado !== 'cancelada'
      ? getCancellationReason(data.motivo_anulacion)
      : existingAppointment.motivo_anulacion;
    const [clients] = await connection.query('SELECT id_usuario FROM clientes WHERE id_cliente = ?', [data.id_cliente]);
    if (clients.length === 0) throw new Error('El cliente seleccionado no existe.');
    const targetMechanicId = mechanicId === null
      ? existingAppointment.id_mecanico
      : mechanicId;
    if (!['completada', 'cancelada'].includes(data.estado)) {
      if (targetMechanicId === null) {
        throw validationError('La cita debe tener un mecánico asignado.');
      }
      await validateAppointmentSchedule(
        connection,
        targetMechanicId,
        data.fecha_cita,
        data.hora_cita,
        serviceIds,
        id
      );
      const scheduleChanged = Number(targetMechanicId) !== Number(existingAppointment.id_mecanico)
        || data.fecha_cita !== existingAppointment.fecha_cita
        || String(data.hora_cita || '').slice(0, 5) !== existingAppointment.hora_cita;
      const wasInactive = ['completada', 'cancelada'].includes(
        String(existingAppointment.estado || '').toLowerCase()
      );
      if (scheduleChanged || wasInactive) {
        await validateMechanicAttendance(connection, targetMechanicId, data.fecha_cita, data.hora_cita);
      }
    }
    await connection.query(
      `UPDATE ${TABLE} SET id_servicio = ?, id_vehiculo = ?, id_usuario = ?, id_cliente = ?, id_mecanico = COALESCE(?, id_mecanico), fecha_cita = ?, hora_cita = ?, estado = ?, motivo_anulacion = ?, observaciones = ?, fecha_registro = ? WHERE ${PK} = ?`,
      [serviceIds[0], data.id_vehiculo, clients[0].id_usuario, data.id_cliente, mechanicId, data.fecha_cita, data.hora_cita, data.estado, motivoAnulacion, data.observaciones || '', data.fecha_registro, id]
    );
    await connection.query('DELETE FROM detalle_agendamiento WHERE id_agendamiento = ?', [id]);
    for (const idServicio of serviceIds) {
      await connection.query(
        'INSERT INTO detalle_agendamiento (id_agendamiento, id_servicio) VALUES (?, ?)',
        [id, idServicio]
      );
    }
    if (data.estado === 'completada' && existingAppointments[0].estado !== 'completada') {
      await addAppointmentHistory(connection, id, data.id_vehiculo, data.fecha_cita);
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_LOCK_DEADLOCK' || error.code === 'ER_LOCK_WAIT_TIMEOUT') {
      throw validationError('La disponibilidad del mecánico cambió mientras se guardaba la cita. Vuelve a intentarlo.', 409);
    }
    if (error.code === 'ER_DUP_ENTRY') {
      throw validationError('No se pudo asignar el mecánico por un conflicto de disponibilidad. Vuelve a intentarlo.', 409);
    }
    throw error;
  } finally {
    connection.release();
  }
  return getById(id);
}

async function remove(id) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query('DELETE FROM detalle_agendamiento WHERE id_agendamiento = ?', [id]);
    const [result] = await connection.query(`DELETE FROM ${TABLE} WHERE ${PK} = ?`, [id]);
    await connection.commit();
    return result.affectedRows > 0;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  getAll, getByVehicleId, getById, create, update, remove,
  validateAppointmentSchedule, syncTimeBasedStatuses,
};
