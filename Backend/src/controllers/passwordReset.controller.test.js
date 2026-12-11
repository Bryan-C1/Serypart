const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const Module = require('node:module');
const test = require('node:test');

const databasePath = require.resolve('../config/db');
const emailServicePath = require.resolve('../services/email.service');
const controllerPath = require.resolve('./passwordReset.controller');

function replaceModule(modulePath, exports) {
  const replacement = new Module(modulePath, module);
  replacement.filename = modulePath;
  replacement.loaded = true;
  replacement.exports = exports;
  require.cache[modulePath] = replacement;
}

function loadController(pool, emailService, t) {
  const previousDatabase = require.cache[databasePath];
  const previousEmailService = require.cache[emailServicePath];
  const previousController = require.cache[controllerPath];
  t.after(() => {
    if (previousDatabase) require.cache[databasePath] = previousDatabase;
    else delete require.cache[databasePath];
    if (previousEmailService) require.cache[emailServicePath] = previousEmailService;
    else delete require.cache[emailServicePath];
    if (previousController) require.cache[controllerPath] = previousController;
    else delete require.cache[controllerPath];
  });

  replaceModule(databasePath, pool);
  replaceModule(emailServicePath, emailService);
  delete require.cache[controllerPath];
  return require(controllerPath);
}

function createResponse() {
  return {
    statusCode: 200,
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
}

test('emails a hashed six-digit code that expires after fifteen minutes', async (t) => {
  const queries = [];
  let sentEmail;
  const pool = {
    async query(sql, values) {
      queries.push({ sql, values });
      if (sql.includes('SELECT id_usuario FROM usuarios')) return [[{ id_usuario: 12 }]];
      if (sql.includes('UPDATE password_reset_tokens')) return [{ affectedRows: 1 }];
      if (sql.includes('INSERT INTO password_reset_tokens')) return [{ insertId: 3 }];
      throw new Error(`Unexpected query: ${sql}`);
    },
  };
  const emailService = {
    createEmailTransporter: () => 'transporter',
    async sendPasswordResetCode(transporter, email, code) {
      sentEmail = { transporter, email, code };
    },
  };
  const controller = loadController(pool, emailService, t);
  const res = createResponse();
  let nextError = null;

  await controller.requestPasswordReset(
    { body: { email: 'Persona@ejemplo.com' } },
    res,
    (error) => { nextError = error || null; }
  );

  const insert = queries.find(({ sql }) => sql.includes('INSERT INTO password_reset_tokens'));
  assert.equal(nextError, null);
  assert.equal(res.statusCode, 200);
  assert.match(insert.sql, /DATE_ADD\(CURRENT_TIMESTAMP, INTERVAL 15 MINUTE\)/);
  assert.equal(insert.values[0], 12);
  assert.match(sentEmail.code, /^\d{6}$/);
  assert.equal(insert.values[1], crypto.createHash('sha256').update(sentEmail.code).digest('hex'));
  assert.equal(sentEmail.email, 'persona@ejemplo.com');
});

test('returns the same response without sending mail for an unknown account', async (t) => {
  let emailSent = false;
  const controller = loadController(
    {
      async query(sql) {
        if (sql.includes('SELECT id_usuario FROM usuarios')) return [[]];
        throw new Error(`Unexpected query: ${sql}`);
      },
    },
    {
      createEmailTransporter: () => 'transporter',
      async sendPasswordResetCode() { emailSent = true; },
    },
    t
  );
  const res = createResponse();

  await controller.requestPasswordReset(
    { body: { email: 'desconocido@ejemplo.com' } },
    res,
    (error) => { throw error; }
  );

  assert.equal(res.statusCode, 200);
  assert.match(res.body.message, /recibirás un código/);
  assert.equal(emailSent, false);
});

test('changes the password and consumes the code in one transaction', async (t) => {
  const code = '123456';
  let passwordHash;
  let committed = false;
  let released = false;
  const connection = {
    async beginTransaction() {},
    async commit() { committed = true; },
    async rollback() { throw new Error('Unexpected rollback'); },
    release() { released = true; },
    async query(sql, values) {
      if (sql.includes('SELECT pr.id_reset')) {
        return [[{
          id_reset: 7,
          id_usuario: 12,
          token_hash: crypto.createHash('sha256').update(code).digest('hex'),
          attempts: 0,
        }]];
      }
      if (sql.includes('UPDATE usuarios SET contraseña')) {
        passwordHash = values[0];
        return [{ affectedRows: 1 }];
      }
      if (sql.includes('UPDATE password_reset_tokens')) return [{ affectedRows: 1 }];
      throw new Error(`Unexpected query: ${sql}`);
    },
  };
  const controller = loadController(
    { async getConnection() { return connection; } },
    {},
    t
  );
  const res = createResponse();
  let nextError = null;

  await controller.resetPassword(
    { body: { email: 'persona@ejemplo.com', code, password: 'NuevaClave123' } },
    res,
    (error) => { nextError = error || null; }
  );

  assert.equal(nextError, null);
  assert.equal(res.statusCode, 200);
  assert.equal(committed, true);
  assert.equal(released, true);
  assert.equal(await require('bcryptjs').compare('NuevaClave123', passwordHash), true);
});

test('counts wrong code attempts and invalidates the code at the limit', async (t) => {
  let attemptUpdate;
  let committed = false;
  const connection = {
    async beginTransaction() {},
    async commit() { committed = true; },
    async rollback() { throw new Error('Unexpected rollback'); },
    release() {},
    async query(sql, values) {
      if (sql.includes('SELECT pr.id_reset')) {
        return [[{
          id_reset: 8,
          id_usuario: 12,
          token_hash: crypto.createHash('sha256').update('123456').digest('hex'),
          attempts: 4,
        }]];
      }
      if (sql.includes('SET attempts = attempts + 1')) {
        attemptUpdate = { sql, values };
        return [{ affectedRows: 1 }];
      }
      throw new Error(`Unexpected query: ${sql}`);
    },
  };
  const controller = loadController(
    { async getConnection() { return connection; } },
    {},
    t
  );
  const res = createResponse();

  await controller.resetPassword(
    { body: { email: 'persona@ejemplo.com', code: '654321', password: 'NuevaClave123' } },
    res,
    (error) => { throw error; }
  );

  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /código no es válido/);
  assert.equal(committed, true);
  assert.match(attemptUpdate.sql, /attempts \+ 1/);
  assert.equal(attemptUpdate.values[0], 5);
  assert.equal(attemptUpdate.values[1], 8);
});

test('rejects expired or already-used codes', async (t) => {
  let rolledBack = false;
  let passwordUpdated = false;
  const connection = {
    async beginTransaction() {},
    async commit() {},
    async rollback() { rolledBack = true; },
    release() {},
    async query(sql) {
      if (sql.includes('SELECT pr.id_reset')) return [[]];
      if (sql.includes('UPDATE usuarios SET contraseña')) passwordUpdated = true;
      throw new Error(`Unexpected query: ${sql}`);
    },
  };
  const controller = loadController(
    { async getConnection() { return connection; } },
    {},
    t
  );
  const res = createResponse();

  await controller.resetPassword(
    { body: { email: 'persona@ejemplo.com', code: '123456', password: 'NuevaClave123' } },
    res,
    (error) => { throw error; }
  );

  assert.equal(res.statusCode, 400);
  assert.equal(rolledBack, true);
  assert.equal(passwordUpdated, false);
});
