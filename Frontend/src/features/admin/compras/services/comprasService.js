import { apiRequest } from "../../../../shared/services/api";

function fromApi(compra) {
  return {
    ...compra,
    id_compra: Number(compra.id_compra),
    id_proveedor: Number(compra.id_proveedor),
    fecha_compra: String(compra.fecha_compra || "").slice(0, 10),
    total: Number(compra.total),
    items: (compra.items || []).map((item) => ({
      ...item,
      id_repuesto: Number(item.id_repuesto),
      cantidad: Number(item.cantidad),
      precio_unitario: Number(item.precio_unitario ?? item.costo_unitario),
      costo_unitario: Number(item.precio_unitario ?? item.costo_unitario),
    })),
  };
}

function toApi(compra) {
  return {
    id_proveedor: Number(compra.id_proveedor),
    fecha_compra: compra.fecha_compra,
    estado: compra.estado,
    items: (compra.items || []).map((item) => ({
      id_repuesto: Number(item.id_repuesto),
      cantidad: Number(item.cantidad),
      precio_unitario: Number(item.precio_unitario ?? item.costo_unitario),
    })),
  };
}

export async function getCompras() {
  const rows = await apiRequest("/compras");
  if (!Array.isArray(rows)) throw new Error("La API devolvió un formato inválido para las compras.");
  return rows.map(fromApi);
}

export async function createCompra(compra) {
  return fromApi(await apiRequest("/compras", { method: "POST", body: toApi(compra) }));
}

export async function updateCompra(id, compra) {
  return fromApi(await apiRequest(`/compras/${id}`, { method: "PUT", body: toApi(compra) }));
}
