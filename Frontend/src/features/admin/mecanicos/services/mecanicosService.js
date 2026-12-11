import { apiRequest } from "../../../../shared/services/api";

let mecanicosCache = [];

function fromApi(mecanico) {
  const rawTipoDocumento = mecanico.tipo_documento || "CC";
  const tipoDocumento = rawTipoDocumento === "V" ? "CC" : rawTipoDocumento;
  const numeroDocumento = mecanico.numero_documento || "";
  return {
    id: Number(mecanico.id_mecanico ?? mecanico.id),
    nombre: mecanico.nombre || "",
    apellido: mecanico.apellido || "",
    tipoDocumento,
    numeroDocumento,
    cedula: numeroDocumento ? `${tipoDocumento}-${numeroDocumento}` : "",
    direccion: mecanico.direccion || "",
    ciudad: mecanico.ciudad || mecanico.municipio || "Medellín",
    departamento: mecanico.departamento || mecanico.departamento_usuario || "Antioquia",
    email: mecanico.email || "",
    telefono: mecanico.telefono || "",
    regionAntioquia: mecanico.region_antioquia
      || ((mecanico.departamento || mecanico.departamento_usuario) === "Antioquia" ? "Valle de Aburrá" : ""),
    especialidad: mecanico.especialidad || "General",
    estado: mecanico.estado || "activo",
    notas: mecanico.notas || "",
  };
}

function toApi(mecanico) {
  return {
    nombre: mecanico.nombre,
    apellido: mecanico.apellido,
    tipo_documento: mecanico.tipoDocumento,
    numero_documento: mecanico.numeroDocumento,
    direccion: mecanico.direccion,
    municipio: mecanico.ciudad,
    departamento: mecanico.departamento,
    email: mecanico.email,
    telefono: mecanico.telefono,
    ciudad: mecanico.ciudad,
    region_antioquia: mecanico.regionAntioquia,
    especialidad: mecanico.especialidad,
    estado: mecanico.estado,
    notas: mecanico.notas,
  };
}

export async function getMecanicos() {
  const rows = await apiRequest("/mecanicos");
  if (!Array.isArray(rows)) throw new Error("La API devolvió un formato inválido para los mecánicos.");
  mecanicosCache = rows.map(fromApi);
  return mecanicosCache;
}

export async function getMecanicosDisponiblesPorAsistencia(fecha) {
  const rows = await apiRequest(`/mecanicos/disponibles?fecha=${encodeURIComponent(fecha)}`);
  if (!Array.isArray(rows)) throw new Error("La API devolvió un formato inválido para las asistencias.");
  return rows.map((row) => ({
    id_mecanico: Number(row.id_mecanico),
    hora_inicio: String(row.hora_inicio || "").slice(0, 5),
    hora_fin: String(row.hora_fin || "").slice(0, 5),
  }));
}

export async function createMecanico(mecanico) {
  const created = fromApi(await apiRequest("/mecanicos", {
    method: "POST",
    body: toApi(mecanico),
  }));
  mecanicosCache = [...mecanicosCache, created];
  return created;
}

export async function updateMecanico(id, mecanico) {
  const updated = fromApi(await apiRequest(`/mecanicos/${id}`, {
    method: "PUT",
    body: toApi(mecanico),
  }));
  mecanicosCache = mecanicosCache.map((item) => item.id === Number(id) ? updated : item);
  return updated;
}

export async function updateMecanicoEstado(id, estado) {
  const updated = fromApi(await apiRequest(`/mecanicos/${id}/estado`, {
    method: "PATCH",
    body: { estado },
  }));
  mecanicosCache = mecanicosCache.map((item) => item.id === Number(id) ? updated : item);
  return updated;
}

export async function deleteMecanico(id) {
  const result = await apiRequest(`/mecanicos/${id}`, { method: "DELETE" });
  if (result?.action === "deleted") {
    mecanicosCache = mecanicosCache.filter((item) => item.id !== Number(id));
    return result.action;
  }
  if (result?.action === "deactivated") {
    mecanicosCache = mecanicosCache.map((item) => (
      item.id === Number(id) ? { ...item, estado: "inactivo" } : item
    ));
    return result.action;
  }
  throw new Error("La API devolvió un resultado inválido al eliminar el mecánico.");
}

export function getMecanicoNombre(id) {
  const mecanico = mecanicosCache.find((item) => String(item.id) === String(id));
  return mecanico ? [mecanico.nombre, mecanico.apellido].filter(Boolean).join(" ") : "—";
}

export async function getActividadMensual(id, inicioMes, fechaSeleccionada) {
  const params = new URLSearchParams({
    mes: inicioMes,
    fecha: fechaSeleccionada,
  });
  return apiRequest(`/mecanicos/${id}/actividad-mensual?${params}`);
}

export async function createAsistenciaMecanico(id, asistencia) {
  return apiRequest(`/mecanicos/${id}/asistencias`, {
    method: "POST",
    body: asistencia,
  });
}

export async function updateAsistenciaMecanico(id, idAsistencia, asistencia) {
  return apiRequest(`/mecanicos/${id}/asistencias/${idAsistencia}`, {
    method: "PUT",
    body: asistencia,
  });
}

export async function deleteAsistenciaMecanico(id, idAsistencia) {
  return apiRequest(`/mecanicos/${id}/asistencias/${idAsistencia}`, { method: "DELETE" });
}
