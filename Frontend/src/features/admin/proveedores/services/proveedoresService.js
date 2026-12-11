import { apiRequest } from "../../../../shared/services/api";

function fromApi(proveedor) {
  return {
    ...proveedor,
    id_proveedor: Number(proveedor.id_proveedor),
    nombre_empresa: proveedor.nombre_empresa || "",
    nombre_cliente: proveedor.nombre_cliente || "",
    nit: proveedor.nit || "",
    tipo_documento: proveedor.tipo_documento || "NIT",
    tipo_persona: proveedor.tipo_persona || "juridica",
    telefono: proveedor.telefono || "",
    email: proveedor.email || "",
    direccion: proveedor.direccion || "",
    notas: proveedor.notas || "",
    estado: proveedor.estado === "anulado" ? "inactivo" : proveedor.estado || "activo",
    asociado: proveedor.asociado === true || Number(proveedor.asociado) === 1,
  };
}

function toApi(proveedor) {
  return {
    nombre_empresa: proveedor.nombre_empresa?.trim(),
    nombre_cliente: proveedor.nombre_cliente?.trim() || null,
    nit: proveedor.nit?.trim() || null,
    tipo_documento: proveedor.tipo_documento || "NIT",
    tipo_persona: proveedor.tipo_persona || "juridica",
    telefono: proveedor.telefono?.trim() || null,
    email: proveedor.email?.trim() || null,
    direccion: proveedor.direccion?.trim() || null,
    notas: proveedor.notas?.trim() || null,
    estado: proveedor.estado,
  };
}

export async function getProveedores() {
  const rows = await apiRequest("/proveedores");
  if (!Array.isArray(rows)) throw new Error("La API devolvió un formato inválido para los proveedores.");
  return rows.map(fromApi);
}

export async function createProveedor(proveedor) {
  return fromApi(await apiRequest("/proveedores", { method: "POST", body: toApi(proveedor) }));
}

export async function updateProveedor(id, proveedor) {
  return fromApi(await apiRequest(`/proveedores/${id}`, { method: "PUT", body: toApi(proveedor) }));
}

export async function deleteProveedor(id) {
  return apiRequest(`/proveedores/${id}`, { method: "DELETE" });
}
