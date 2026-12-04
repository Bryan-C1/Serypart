export function parseDurationTextToMinutes(value) {
  const match = /^\s*(\d+(?:[.,]\d+)?)\s*(min(?:utos?)?|mins?|m|h(?:r(?:s)?|oras?)?)\s*$/i.exec(
    String(value || ""),
  );
  if (!match) return null;
  const amount = Number(match[1].replace(",", "."));
  const minutes = /^h/i.test(match[2]) ? amount * 60 : amount;
  return Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes) : null;
}

export function convertDurationToMinutes(value, unit) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const minutes = unit === "horas" ? amount * 60 : amount;
  const roundedMinutes = Math.round(minutes);
  return Math.abs(minutes - roundedMinutes) < 1e-8
    && roundedMinutes > 0
    && roundedMinutes <= 24 * 60
    ? roundedMinutes
    : null;
}

export function formatDurationLabel(value) {
  const minutes = Number(value);
  if (!Number.isSafeInteger(minutes) || minutes <= 0) return "";
  if (minutes % 60 === 0) {
    const hours = minutes / 60;
    return `${hours} ${hours === 1 ? "hr" : "hrs"}`;
  }
  return `${minutes} min`;
}

export function getServiceDurationMinutes(service) {
  if (service?.duracion_minutos != null && String(service.duracion_minutos).trim() !== "") {
    const minutes = Number(service.duracion_minutos);
    return Number.isSafeInteger(minutes) && minutes > 0 ? minutes : null;
  }
  return parseDurationTextToMinutes(service?.duracion_estimada);
}
