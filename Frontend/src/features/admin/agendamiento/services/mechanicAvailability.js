import { getServiceDurationMinutes } from "../../../../shared/utils/serviceDuration";

function parseClock(value) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(value || "").slice(0, 5));
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

export function getTotalServiceDurationMinutes(services) {
  if (!services.length) return null;
  let total = 0;
  for (const service of services) {
    const duration = getServiceDurationMinutes(service);
    if (!Number.isInteger(duration) || duration <= 0) return null;
    total += duration;
  }
  return total;
}

export function getAppointmentDurationMinutes(appointment, servicesCatalog = []) {
  if (appointment.duracion_total_minutos != null && Number.isFinite(Number(appointment.duracion_total_minutos))) {
    const duration = Number(appointment.duracion_total_minutos);
    return duration > 0 ? duration : null;
  }
  const services = (appointment.servicios || []).map((appointmentService) => {
    const serviceId = Number(appointmentService.id_servicio ?? appointmentService.id);
    const catalogService = servicesCatalog.find((service) => Number(service.id) === serviceId);
    return {
      ...appointmentService,
      duracion_minutos: appointmentService.duracion_minutos ?? catalogService?.duracion_minutos,
      duracion_estimada: appointmentService.duracion_estimada || catalogService?.duracion_estimada,
    };
  });
  return getTotalServiceDurationMinutes(services);
}

function isActiveAppointment(appointment) {
  return !["completada", "cancelada", "anulada"].includes(
    String(appointment.estado || "").toLowerCase(),
  );
}

export function getMechanicAvailability({
  mechanic,
  appointments,
  date,
  time,
  services,
  servicesCatalog = [],
  excludeAppointmentId,
}) {
  const start = parseClock(time);
  const duration = getTotalServiceDurationMinutes(services);
  if (!date || start === null || duration === null) {
    return { available: false, reason: "Completa la fecha, hora y duración de los servicios." };
  }
  if (start + duration > 24 * 60) {
    return { available: false, reason: "Los servicios deben finalizar antes de la medianoche." };
  }
  if (String(mechanic.estado || "").toLowerCase() !== "activo") {
    return { available: false, reason: "Mecánico inactivo." };
  }

  const end = start + duration;
  const mechanicAppointments = appointments.filter((appointment) =>
    String(appointment.id_mecanico) === String(mechanic.id)
    && String(appointment.id) !== String(excludeAppointmentId)
    && String(appointment.fecha_cita || "").slice(0, 10) === date
    && isActiveAppointment(appointment),
  );

  for (const appointment of mechanicAppointments) {
    const appointmentStart = parseClock(appointment.hora_cita);
    const appointmentDuration = getAppointmentDurationMinutes(appointment, servicesCatalog);
    if (appointmentStart === null || appointmentDuration === null
      || appointmentStart + appointmentDuration > 24 * 60) {
      return {
        available: false,
        reason: `La duración de la cita #${appointment.id} no está definida.`,
        appointments: mechanicAppointments,
      };
    }

    const appointmentEnd = appointmentStart + appointmentDuration;
    if (start < appointmentEnd && appointmentStart < end) {
      return {
        available: false,
        reason: `Se cruza con la cita #${appointment.id}.`,
        appointments: mechanicAppointments,
      };
    }
  }

  return { available: true, reason: "", appointments: mechanicAppointments };
}
