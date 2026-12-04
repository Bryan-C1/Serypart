import { apiRequest } from "../../../../shared/services/api";
import {
  convertDurationToMinutes,
  formatDurationLabel,
  getServiceDurationMinutes,
} from "../../../../shared/utils/serviceDuration";

function fromApi(servicio) {
  const duracionMinutos = getServiceDurationMinutes(servicio);
  return {
    ...servicio,
    id: servicio.id_servicio,
    id_servicio_padre: servicio.id_servicio_padre == null ? null : Number(servicio.id_servicio_padre),
    precio: Number(servicio.precio),
    descripcion: servicio.descripcion || "",
    duracion_minutos: duracionMinutos,
    duracion_valor: duracionMinutos == null ? "" : String(duracionMinutos),
    duracion_unidad: "minutos",
    duracion_estimada: formatDurationLabel(duracionMinutos) || servicio.duracion_estimada || "",
    id_tipo_vehiculo: Number(servicio.id_tipo_vehiculo),
    imagen: servicio.foto || "",
  };
}

function toFormData(servicio, allowMissingDuration = false) {
  const duracionMinutos = servicio.duracion_valor === undefined
    ? getServiceDurationMinutes(servicio)
    : convertDurationToMinutes(servicio.duracion_valor, servicio.duracion_unidad);
  const preserveLegacyDuration = allowMissingDuration
    && duracionMinutos === null
    && servicio.duracion_valor === ""
    && servicio.duracion_minutos == null;
  if (duracionMinutos === null && !preserveLegacyDuration) {
    throw new Error("La duración debe ser un valor válido en minutos u horas.");
  }

  const body = new FormData();
  body.append("nombre", servicio.nombre);
  body.append("descripcion", servicio.descripcion || "");
  body.append("precio", String(servicio.precio));
  if (duracionMinutos !== null) body.append("duracion_minutos", String(duracionMinutos));
  body.append("estado", servicio.estado);
  body.append("id_tipo_vehiculo", String(servicio.id_tipo_vehiculo));
  body.append("id_servicio_padre", servicio.id_servicio_padre == null ? "" : String(servicio.id_servicio_padre));

  if (servicio.imagenArchivo) {
    body.append("foto", servicio.imagenArchivo);
  } else {
    body.append("foto", servicio.imagen || "");
  }
  return body;
}

export async function getServicios() {
  const servicios = await apiRequest("/servicios");
  return servicios.map(fromApi);
}

export async function createServicio(servicio) {
  return fromApi(await apiRequest("/servicios", {
    method: "POST",
    body: toFormData(servicio),
  }));
}

export async function updateServicio(id, servicio) {
  return fromApi(await apiRequest(`/servicios/${id}`, {
    method: "PUT",
    body: toFormData(servicio, true),
  }));
}

export async function deleteServicio(id) {
  await apiRequest(`/servicios/${id}`, { method: "DELETE" });
}
