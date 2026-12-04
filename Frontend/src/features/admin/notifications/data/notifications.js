import { Building2, CalendarCheck, CreditCard, Package, ShoppingCart } from "lucide-react";

const notificationTypes = {
  agendamiento: { category: "Taller", icon: CalendarCheck, detailType: "citas" },
  ventas: { category: "Finanzas", icon: CreditCard },
  repuestos: { category: "Inventario", icon: Package },
  proveedores: { category: "Administración", icon: Building2 },
  compras: { category: "Compras", icon: ShoppingCart },
};

function getRelativeTime(value) {
  const timestamp = new Date(String(value || "").replace(" ", "T")).getTime();
  if (!Number.isFinite(timestamp)) return "Fecha no disponible";

  const seconds = Math.round((timestamp - Date.now()) / 1000);
  const formatter = new Intl.RelativeTimeFormat("es", { numeric: "auto" });
  if (Math.abs(seconds) < 60) return formatter.format(seconds, "second");
  if (Math.abs(seconds) < 3600) return formatter.format(Math.round(seconds / 60), "minute");
  if (Math.abs(seconds) < 86400) return formatter.format(Math.round(seconds / 3600), "hour");
  return formatter.format(Math.round(seconds / 86400), "day");
}

export function normalizeNotification(notification) {
  const type = notification.type;
  const presentation = notificationTypes[type];
  const recordId = Number(notification.record_id);

  if (!presentation || !Number.isInteger(recordId) || recordId <= 0) {
    throw new Error("La API devolvió una notificación con datos inválidos.");
  }

  return {
    id: Number(notification.id),
    title: notification.title,
    message: notification.message,
    category: notification.category || presentation.category,
    time: getRelativeTime(notification.created_at),
    icon: presentation.icon,
    path: `/busqueda/detalle/${presentation.detailType || type}/${recordId}`,
  };
}
