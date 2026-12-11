import { apiRequest } from "../../../../shared/services/api";

function normalizeRole(role) {
  return {
    ...role,
    id: Number(role.id_rol),
    usuariosAsignados: Number(role.usuariosAsignados ?? 0),
  };
}

export async function getRoles() {
  const roles = await apiRequest("/roles");
  return roles.map(normalizeRole);
}

export async function createRole(data) {
  const role = await apiRequest("/roles", { method: "POST", body: data });
  return normalizeRole(role);
}

export async function updateRole(id, data) {
  const role = await apiRequest(`/roles/${id}`, { method: "PUT", body: data });
  return normalizeRole(role);
}