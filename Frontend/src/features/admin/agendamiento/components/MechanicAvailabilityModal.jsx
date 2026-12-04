import { X } from "lucide-react";
import {
  getAppointmentDurationMinutes,
  getMechanicAvailability,
  getTotalServiceDurationMinutes,
} from "../services/mechanicAvailability";

function formatEndTime(startTime, duration) {
  const [hours, minutes] = String(startTime || "").slice(0, 5).split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || duration == null) return "";
  const end = hours * 60 + minutes + duration;
  if (end >= 24 * 60) return "después de medianoche";
  return `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
}

function appointmentServicesLabel(appointment) {
  return (appointment.servicios || [])
    .map((service) => [service.nombre, service.descripcion].filter(Boolean).join(" — "))
    .filter(Boolean)
    .join(", ") || "Servicio sin descripción";
}

export function MechanicAvailabilityModal({
  open,
  onClose,
  onSelect,
  mechanics,
  appointments,
  date,
  time,
  services,
  servicesCatalog,
  excludeAppointmentId,
}) {
  if (!open) return null;

  const requestedDuration = getTotalServiceDurationMinutes(services);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="mechanic-availability-title"
        className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-lg border border-border bg-card shadow-xl"
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-border bg-card p-5">
          <div>
            <h2 id="mechanic-availability-title" className="text-xl font-semibold">Disponibilidad de mecánicos</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Duración de esta cita: {requestedDuration == null ? "no definida" : `${requestedDuration} min`}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar disponibilidad de mecánicos" className="text-muted-foreground hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-3 p-5">
          {!date || !time || requestedDuration == null ? (
            <p role="status" className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm">
              Selecciona fecha, hora y servicios con duración estimada válida para habilitar la asignación.
            </p>
          ) : null}
          {mechanics.map((mechanic) => {
            const availability = getMechanicAvailability({
              mechanic,
              appointments,
              date,
              time,
              services,
              servicesCatalog,
              excludeAppointmentId,
            });
            const mechanicAppointments = availability.appointments || appointments.filter((appointment) =>
              String(appointment.id_mecanico) === String(mechanic.id)
              && String(appointment.fecha_cita || "").slice(0, 10) === date
              && String(appointment.id) !== String(excludeAppointmentId)
              && !["completada", "cancelada", "anulada"].includes(String(appointment.estado || "").toLowerCase()),
            );

            return (
              <article key={mechanic.id} className="rounded-lg border border-border p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-medium">{mechanic.nombre} {mechanic.apellido || ""}</h3>
                    <p className={`mt-1 text-sm ${availability.available ? "text-success" : "text-muted-foreground"}`}>
                      {availability.available ? "Disponible en este horario" : availability.reason}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!availability.available}
                    onClick={() => {
                      onSelect(mechanic);
                      onClose();
                    }}
                    className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Habilitar y seleccionar
                  </button>
                </div>
                {mechanicAppointments.length > 0 ? (
                  <ul className="mt-3 space-y-2 border-t border-border pt-3 text-sm">
                    {mechanicAppointments.map((appointment) => {
                      const duration = getAppointmentDurationMinutes(appointment, servicesCatalog);
                      return (
                        <li key={appointment.id} className="text-muted-foreground">
                          <span className="font-medium text-foreground">
                            Cita #{appointment.id} · {appointment.hora_cita}
                            {duration == null ? "" : `–${formatEndTime(appointment.hora_cita, duration)}`}
                            {appointment.estado ? ` · ${String(appointment.estado).replace("_", " ")}` : ""}
                          </span>
                          <span className="block">{appointmentServicesLabel(appointment)}</span>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="mt-3 border-t border-border pt-3 text-sm text-muted-foreground">
                    Sin citas pendientes para la fecha seleccionada.
                  </p>
                )}
              </article>
            );
          })}
          {mechanics.length === 0 && (
            <p className="text-sm text-muted-foreground">No hay mecánicos registrados.</p>
          )}
        </div>
      </div>
    </div>
  );
}
