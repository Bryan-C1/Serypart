const assert = require('node:assert/strict');
const test = require('node:test');
const pool = require('../config/db');
const { requireModulePermission } = require('./auth.middleware');

async function runPermissionCheck({
  permissions,
  method,
  moduleKey = 'clientes',
  id_rol = 1,
  roleName = 'Operador',
  email,
}) {
  const originalQuery = pool.query;
  pool.query = async () => [[{ permisos: permissions, nombre: roleName }]];

  const req = { user: { id_rol, email }, method, headers: {} };
  const res = {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  let nextCalled = false;
  let nextError = null;

  try {
    await requireModulePermission(moduleKey)(req, res, (error) => {
      nextCalled = true;
      nextError = error || null;
    });
  } finally {
    pool.query = originalQuery;
  }

  return { req, res, nextCalled, nextError };
}

test('allows only actions enabled for the assigned role', async () => {
  const permissions = { clientes: { ver: true, crear: false, editar: true, eliminar: false } };

  const view = await runPermissionCheck({ permissions, method: 'GET' });
  assert.equal(view.nextCalled, true);
  assert.equal(view.nextError, null);

  const create = await runPermissionCheck({ permissions, method: 'POST' });
  assert.equal(create.nextCalled, false);
  assert.equal(create.res.statusCode, 403);
});

test('allows the user-management form to load role choices', async () => {
  const permissions = { usuarios: { ver: true, crear: true, editar: false, eliminar: false } };
  const result = await runPermissionCheck({ permissions, method: 'GET', moduleKey: 'roles' });

  assert.equal(result.nextCalled, true);
  assert.equal(result.nextError, null);
});

test('denies access without an assigned role', async () => {
  const result = await runPermissionCheck({ permissions: {}, method: 'GET', id_rol: null });

  assert.equal(result.nextCalled, false);
  assert.equal(result.res.statusCode, 403);
});

test('preserves access for legacy administrator roles without configured permissions', async () => {
  for (const permissions of [null, '{}']) {
    const result = await runPermissionCheck({
      permissions,
      method: 'DELETE',
      moduleKey: 'roles',
      roleName: 'Administrador',
    });

    assert.equal(result.nextCalled, true);
    assert.equal(result.nextError, null);
  }
});

test('does not remove administrator permissions when stored permissions are partial', async () => {
  const result = await runPermissionCheck({
    permissions: { clientes: { ver: false, eliminar: false } },
    method: 'DELETE',
    moduleKey: 'clientes',
    roleName: 'Administrador',
  });

  assert.equal(result.nextCalled, true);
  assert.equal(result.nextError, null);
});

test('grants full access to the configured administrator account without a role', async () => {
  const result = await runPermissionCheck({
    permissions: {},
    method: 'GET',
    moduleKey: 'clientes',
    id_rol: null,
    email: 'BrayanOrlando102@gmail.com',
  });

  assert.equal(result.nextCalled, true);
  assert.equal(result.nextError, null);
});
