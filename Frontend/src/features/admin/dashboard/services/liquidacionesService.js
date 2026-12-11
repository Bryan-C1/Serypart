import { apiRequest } from "../../../../shared/services/api";

export async function getResumenLiquidaciones({ desde, hasta }) {
  const params = new URLSearchParams({ desde, hasta });
  const resumen = await apiRequest(`/liquidaciones/resumen?${params}`);
  if (!Array.isArray(resumen.mecanicos)) {
    throw new Error("La API devolvió un formato inválido para las liquidaciones.");
  }
  return resumen;
}
