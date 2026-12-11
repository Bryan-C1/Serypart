const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const {
  createEmailTransporter,
  sendPasswordResetCode,
} = require('../services/email.service');

const requestAcceptedMessage = 'Si existe una cuenta con ese correo, recibirás un código para restablecer tu contraseña.';
const invalidCodeMessage = 'El código no es válido o venció. Solicita uno nuevo e inténtalo otra vez.';
const maximumCodeAttempts = 5;

function hashCode(code) {
  return crypto.createHash('sha256').update(code).digest('hex');
}

async function requestPasswordReset(req, res, next) {
  try {
    const body = req.body || {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return res.status(400).json({ message: 'Ingresa un correo electrónico válido.' });
    }

    const [users] = await pool.query(
      'SELECT id_usuario FROM usuarios WHERE LOWER(email) = ? LIMIT 1',
      [email]
    );
    if (!users.length) return res.json({ message: requestAcceptedMessage });

    const code = String(crypto.randomInt(100000, 1000000));
    const transporter = createEmailTransporter();
    await pool.query(
      `UPDATE password_reset_tokens
          SET used_at = CURRENT_TIMESTAMP
        WHERE id_usuario = ? AND used_at IS NULL`,
      [users[0].id_usuario]
    );
    await pool.query(
      `INSERT INTO password_reset_tokens (id_usuario, token_hash, expires_at)
       VALUES (?, ?, DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 15 MINUTE))`,
      [users[0].id_usuario, hashCode(code)]
    );

    await sendPasswordResetCode(transporter, email, code);
    return res.json({ message: requestAcceptedMessage });
  } catch (error) {
    return next(error);
  }
}

async function resetPassword(req, res, next) {
  const { email: rawEmail, code, password } = req.body || {};
  const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return res.status(400).json({ message: 'Ingresa un correo electrónico válido.' });
  }
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ message: 'Ingresa el código de seis dígitos que recibiste.' });
  }
  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ message: 'La contraseña debe tener al menos 8 caracteres.' });
  }

  let connection;
  let transactionStarted = false;
  try {
    const submittedHash = hashCode(code);
    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;

    const [tokens] = await connection.query(
      `SELECT pr.id_reset, pr.id_usuario, pr.token_hash, pr.attempts
         FROM password_reset_tokens pr
         JOIN usuarios u ON u.id_usuario = pr.id_usuario
        WHERE LOWER(u.email) = ?
          AND pr.used_at IS NULL
          AND pr.expires_at > CURRENT_TIMESTAMP
        ORDER BY pr.created_at DESC, pr.id_reset DESC
        LIMIT 1 FOR UPDATE`,
      [email]
    );
    if (!tokens.length) {
      await connection.rollback();
      transactionStarted = false;
      return res.status(400).json({ message: invalidCodeMessage });
    }

    const resetCode = tokens[0];
    if (resetCode.attempts >= maximumCodeAttempts) {
      await connection.query(
        'UPDATE password_reset_tokens SET used_at = CURRENT_TIMESTAMP WHERE id_reset = ?',
        [resetCode.id_reset]
      );
      await connection.commit();
      transactionStarted = false;
      return res.status(400).json({ message: invalidCodeMessage });
    }

    const storedHash = Buffer.from(resetCode.token_hash, 'hex');
    const isCodeValid = storedHash.length === Buffer.from(submittedHash, 'hex').length
      && crypto.timingSafeEqual(storedHash, Buffer.from(submittedHash, 'hex'));
    if (!isCodeValid) {
      await connection.query(
        `UPDATE password_reset_tokens
            SET attempts = attempts + 1,
                used_at = IF(attempts + 1 >= ?, CURRENT_TIMESTAMP, used_at)
          WHERE id_reset = ?`,
        [maximumCodeAttempts, resetCode.id_reset]
      );
      await connection.commit();
      transactionStarted = false;
      return res.status(400).json({ message: invalidCodeMessage });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [updateResult] = await connection.query(
      'UPDATE usuarios SET contraseña = ? WHERE id_usuario = ?',
      [passwordHash, resetCode.id_usuario]
    );
    if (updateResult.affectedRows !== 1) {
      await connection.rollback();
      transactionStarted = false;
      return res.status(400).json({ message: invalidCodeMessage });
    }

    await connection.query(
      `UPDATE password_reset_tokens
          SET used_at = CURRENT_TIMESTAMP
        WHERE id_usuario = ? AND used_at IS NULL`,
      [resetCode.id_usuario]
    );
    await connection.commit();
    transactionStarted = false;
    return res.json({ message: 'Tu contraseña fue actualizada. Ya puedes iniciar sesión.' });
  } catch (error) {
    if (transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        return next(rollbackError);
      }
    }
    return next(error);
  } finally {
    if (connection) connection.release();
  }
}

module.exports = { requestPasswordReset, resetPassword };
