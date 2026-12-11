const moduleKeys = [
  'clientes',
  'vehiculos',
  'servicios',
  'mecanicos',
  'agendamiento',
  'repuestos',
  'proveedores',
  'ventas',
  'compras',
  'ganancias',
  'roles',
  'usuarios',
  'configuracion',
];

const actionKeys = ['ver', 'crear', 'editar', 'eliminar'];
const administratorEmails = new Set(['brayanorlando102@gmail.com']);

function isAdministrator(roleName) {
  return roleName?.trim().toLowerCase() === 'administrador';
}

function isAdministratorAccount(email) {
  return administratorEmails.has(email?.trim().toLowerCase());
}

function getFullPermissions() {
  return Object.fromEntries(moduleKeys.map((moduleKey) => [
    moduleKey,
    Object.fromEntries(actionKeys.map((actionKey) => [actionKey, true])),
  ]));
}

function getRolePermissions(roleName, storedPermissions, email) {
  if (isAdministrator(roleName) || isAdministratorAccount(email)) return getFullPermissions();

  const permissions = typeof storedPermissions === 'string'
    ? JSON.parse(storedPermissions)
    : storedPermissions;
  return permissions || {};
}

module.exports = {
  getFullPermissions,
  getRolePermissions,
  isAdministrator,
  isAdministratorAccount,
  moduleKeys,
};
