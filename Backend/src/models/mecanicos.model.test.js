const assert = require('node:assert/strict');
const Module = require('node:module');
const test = require('node:test');

const databasePath = require.resolve('../config/db');
const modelPath = require.resolve('./mecanicos.model');

function loadModelWithPool(pool) {
  const databaseModule = new Module(databasePath, module);
  databaseModule.filename = databasePath;
  databaseModule.loaded = true;
  databaseModule.exports = pool;
  require.cache[databasePath] = databaseModule;
  delete require.cache[modelPath];
  return require(modelPath);
}

function createPool(associationRows) {
  const queries = [];
  let committed = false;
  let rolledBack = false;
  const connection = {
    async beginTransaction() {},
    async commit() { committed = true; },
    async rollback() { rolledBack = true; },
    release() {},
    async query(sql) {
      queries.push(sql);
      if (sql.includes('SELECT id_usuario FROM mecanicos')) {
        return [[{ id_usuario: 42 }]];
      }
      if (sql.includes('mechanic_associations')) {
        return [associationRows];
      }
      return [{ affectedRows: 1 }];
    },
  };
  return {
    pool: { async getConnection() { return connection; } },
    queries,
    wasCommitted: () => committed,
    wasRolledBack: () => rolledBack,
  };
}

test('removes a mechanic only when there are no associated records', async (t) => {
  const previousDatabaseModule = require.cache[databasePath];
  const previousModelModule = require.cache[modelPath];
  t.after(() => {
    if (previousDatabaseModule) require.cache[databasePath] = previousDatabaseModule;
    else delete require.cache[databasePath];
    if (previousModelModule) require.cache[modelPath] = previousModelModule;
    else delete require.cache[modelPath];
  });

  const unassociated = createPool([]);
  const unassociatedModel = loadModelWithPool(unassociated.pool);
  assert.deepEqual(await unassociatedModel.remove(7), { action: 'deleted' });
  const associationQuery = unassociated.queries.find((sql) => sql.includes('mechanic_associations'));
  assert.match(associationQuery, /FROM agendamiento/);
  assert.match(associationQuery, /FROM asistencias_mecanicos/);
  assert.match(associationQuery, /FROM trabajos_mecanicos/);
  assert.ok(unassociated.queries.some((sql) => sql.includes('DELETE FROM mecanicos')));
  assert.ok(unassociated.queries.some((sql) => sql.includes("estado = 'inactivo'")));
  assert.equal(unassociated.wasCommitted(), true);
  assert.equal(unassociated.wasRolledBack(), false);

  const associated = createPool([{ id: 11 }]);
  const associatedModel = loadModelWithPool(associated.pool);
  assert.deepEqual(await associatedModel.remove(7), { action: 'annulled' });
  assert.equal(associated.queries.some((sql) => sql.includes('DELETE FROM mecanicos')), false);
  assert.ok(associated.queries.some((sql) => sql.includes("estado = 'anulado'")));
  assert.equal(associated.wasCommitted(), true);
  assert.equal(associated.wasRolledBack(), false);
});

test('updates a mechanic status without requiring a profile update', async (t) => {
  const previousDatabaseModule = require.cache[databasePath];
  const previousModelModule = require.cache[modelPath];
  t.after(() => {
    if (previousDatabaseModule) require.cache[databasePath] = previousDatabaseModule;
    else delete require.cache[databasePath];
    if (previousModelModule) require.cache[modelPath] = previousModelModule;
    else delete require.cache[modelPath];
  });

  const queries = [];
  let storedStatus = 'anulado';
  const pool = {
    async query(sql, values) {
      queries.push({ sql, values });
      if (sql.includes('SELECT id_usuario FROM mecanicos')) {
        return [[{ id_usuario: 42 }]];
      }
      if (sql.includes('UPDATE usuarios SET estado = ?')) {
        storedStatus = values[0];
        return [{ affectedRows: 1 }];
      }
      if (sql.includes('JOIN usuarios')) {
        return [[{ id_mecanico: 7, id_usuario: 42, estado: storedStatus }]];
      }
      throw new Error(`Unexpected query: ${sql}`);
    },
  };
  const model = loadModelWithPool(pool);

  const updated = await model.updateStatus(7, 'activo');

  assert.equal(updated.estado, 'activo');
  assert.ok(queries.some(({ sql }) => sql.includes('UPDATE usuarios SET estado = ?')));
  assert.equal(queries.length, 3);
  await assert.rejects(() => model.updateStatus(7, 'estado-invalido'), /estado del mecánico no es válido/);
});
