import { apiRequest } from "../../../../shared/services/api";
import { normalizeNotification } from "../data/notifications";

export async function getNotifications() {
  const rows = await apiRequest("/notificaciones");
  if (!Array.isArray(rows)) {
    throw new Error("La API devolvió un formato inválido para las notificaciones.");
  }
  return rows.map(normalizeNotification);
}