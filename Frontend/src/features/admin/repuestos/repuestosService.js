import { apiRequest } from "../../../../shared/services/api";

function fromApi(repuesto) {
  const stock = Number(repuesto.stock);
  const stockMinimo = Number(repuesto.stock_minimo);
  return {
    ...repuesto,
    id_repuesto: Number(repuesto.id_repuesto),
    id_marca_repuesto: repuesto.id_marca_repuesto == null ? "" : Number(repuesto.id_marca_repuesto),
    precio_unitario: Number(repuesto.precio_unitario),
    stock,
    stock_minimo: stockMinimo,
    referencia: repuesto.referencia || "",
    descripcion: repuesto.descripcion || "",
    estado: repuesto.estado === "anulado"
      ? stock === 0 ? "agotado" : stock <= stockMinimo ? "bajo_stock" : "disponible"
      : repuesto.estado,
    asociado: repuesto.asociado === true || Number(repuesto.asociado) === 1,
  };
}

function toApi(repuesto) {
  return {
    nombre: repuesto.nombre?.trim(),
    referencia: repuesto.referencia?.trim() || null,
    descripcion: repuesto.descripcion?.trim() || null,
    id_marca_repuesto: repuesto.id_marca_repuesto || null,
    precio_unitario: Number(repuesto.precio_unitario),
    stock: Number(repuesto.stock),
    stock_minimo: Number(repuesto.stock_minimo),
    estado: repuesto.estado,
  };
}

export async function getRepuestos() {
  const rows = await apiRequest("/repuestos");
  if (!Array.isArray(rows)) throw new Error("La API devolvió un formato inválido para los repuestos.");
  return rows.map(fromApi);
}

export async function getMarcasRepuesto() {
  const rows = await apiRequest("/marcas-repuesto");
  if (!Array.isArray(rows)) throw new Error("La API devolvió un formato inválido para las marcas.");
  return rows.map((row) => ({ id: Number(row.id_marca_repuesto), nombre: row.nombre }));
}

export async function createMarcaRepuesto(nombre) {
  const row = await apiRequest("/marcas-repuesto", {
    method: "POST",
    body: { nombre: nombre.trim(), descripcion: "" },
  });
  if (!row?.id_marca_repuesto) throw new Error("La API no devolvió el identificador de la marca.");
  return { id: Number(row.id_marca_repuesto), nombre: row.nombre };
}

export async function createRepuesto(repuesto) {
  return fromApi(await apiRequest("/repuestos", { method: "POST", body: toApi(repuesto) }));
}

export async function updateRepuesto(id, repuesto) {
  return fromApi(await apiRequest(`/repuestos/${id}`, { method: "PUT", body: toApi(repuesto) }));
}

export async function deleteRepuesto(id) {
  return apiRequest(`/repuestos/${id}`, { method: "DELETE" });
}
