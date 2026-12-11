const nodemailer = require('nodemailer');

function createEmailTransporter() {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  const port = Number(process.env.SMTP_PORT || 587);

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !Number.isInteger(port) || port < 1 || port > 65535) {
    const error = new Error('El servicio de correo no está configurado correctamente.');
    error.status = 503;
    throw error;
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: String(process.env.SMTP_SECURE).toLowerCase() === 'true',
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
}

async function sendPasswordResetCode(transporter, email, code) {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  await transporter.sendMail({
    from,
    to: email,
    subject: 'Código para restablecer tu contraseña - SeryPart',
    text: `Tu código para restablecer la contraseña es: ${code}. Vence en 15 minutos. Si no solicitaste este cambio, ignora este mensaje.`,
    html: `<p>Tu código para restablecer la contraseña es:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p><p>Vence en 15 minutos. Si no solicitaste este cambio, ignora este mensaje.</p>`,
  });
}

module.exports = {
  createEmailTransporter,
  sendPasswordResetCode,
};
