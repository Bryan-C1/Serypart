export const CURRENT_USER_STORAGE_KEY = "serypart.currentUser";
const administratorEmails = new Set(["brayanorlando102@gmail.com"]);

export function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem(CURRENT_USER_STORAGE_KEY) || "null");
  } catch {
    return null;
  }
}

export function hasPermission(module, action = "ver", user = getCurrentUser()) {
  const role = user?.role;
  const isAdministratorAccount = administratorEmails.has(user?.email?.trim().toLowerCase());
  if (isAdministratorAccount) return true;

  const isLegacyAdministrator = role?.nombre?.trim().toLowerCase() === "administrador"
    && Object.keys(role.permisos || {}).length === 0;
  if (isLegacyAdministrator) return true;

  return role?.permisos?.[module]?.[action] === true;
}

export function getUserInitials(user) {
  const value = user?.name || user?.email || "";
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (parts.length > 1) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return value.slice(0, 2).toUpperCase() || "US";
}
