function parseServiceDurationMinutes(value) {
  const match = /^\s*(\d+(?:[.,]\d+)?)\s*(min(?:utos?)?|mins?|m|h(?:r(?:s)?|oras?)?)\s*$/i.exec(
    String(value || '')
  );
  if (!match) return null;
  const amount = Number(match[1].replace(',', '.'));
  const minutes = /^h/i.test(match[2]) ? amount * 60 : amount;
  return Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes) : null;
}

function getServiceDurationMinutes(service) {
  if (service.duracion_minutos != null && String(service.duracion_minutos).trim() !== '') {
    const minutes = Number(service.duracion_minutos);
    return Number.isSafeInteger(minutes) && minutes > 0 ? minutes : null;
  }
  return parseServiceDurationMinutes(service.duracion_estimada);
}

function getDurationMinutesFromInput(data) {
  const value = data.duracion_minutos;
  const minutes = value == null || String(value).trim() === ''
    ? parseServiceDurationMinutes(data.duracion_estimada)
    : Number(value);
  return Number.isSafeInteger(minutes) && minutes > 0 && minutes <= 24 * 60
    ? minutes
    : null;
}

function formatServiceDuration(minutes) {
  if (minutes % 60 === 0) {
    const hours = minutes / 60;
    return `${hours} ${hours === 1 ? 'hr' : 'hrs'}`;
  }
  return `${minutes} min`;
}

module.exports = {
  parseServiceDurationMinutes,
  getServiceDurationMinutes,
  getDurationMinutesFromInput,
  formatServiceDuration,
};
