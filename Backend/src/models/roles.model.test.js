const assert = require('node:assert/strict');
const Module = require('node:module');
const test = require('node:test');
const { getFullPermissions } = require('../utils/rolePermissions');

const databasePath = require.resolve('../config/db');
const modelPath = require.resolve('./roles.model');

function loadModelWithPool(pool) {
  const databaseModule = new Module(databasePath, module);
  databaseModule.filename = databasePath;
  databaseModule.loaded = true;
  databaseModule.exports = pool;
  require.cache[databasePath] = databaseModule;
  delete require.cache[modelPath];
  return require(modelPath);
}

test('preserves all permissions and the name of the administrator role on update', async (t) => {
  const previousDatabaseModule = require.cache[databasePath];
  const previousModelModule = require.cache[modelPath];
  t.after(() => {
    if (previousDatabaseModule) require.cache[databasePath] = previousDatabaseModule;
    else delete require.cache[databasePath];
    if (previousModelModule) require.cache[modelPath] = previousModelModule;
    else delete require.cache[modelPath];
  });

  const queries = [];
  const pool = {
    async query(sql, values) {
      queries.push({ sql, values });
      if (sql.startsWith('SELECT * FROM roles')) {
        return [[{
          id_rol: 1,
          nombre: 'Administrador',
          descripcion: 'Acceso total',
          permisos: '{"clientes":{"ver":false}}',
          estado: 'activo',
        }]];
      }
      if (sql.startsWith('UPDATE roles SET')) return [{ affectedRows: 1 }];
      throw new Error(`Unexpected query: ${sql}`);
    },
  };
  const model = loadModelWithPool(pool);

  const updatedRole = await model.update(1, {
    nombre: 'Operador',
    descripcion: 'Cambio solicitado',
    permisos: { clientes: { ver: false } },
    estado: 'inactivo',
  });

  const updateQuery = queries.find(({ sql }) => sql.startsWith('UPDATE roles SET'));
  assert.equal(updateQuery.values[0], 'Administrador');
  assert.deepEqual(JSON.parse(updateQuery.values[2]), getFullPermissions());
  assert.equal(updateQuery.values[3], 'activo');
  assert.deepEqual(updatedRole.permisos, getFullPermissions());
});
