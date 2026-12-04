async function addNotification(connection, notification) {
  const { type, recordId, title, message, category } = notification;
  await connection.query(
    `INSERT INTO notificaciones (tipo, id_registro, titulo, mensaje, categoria)
     VALUES (?, ?, ?, ?, ?)`,
    [type, recordId, title, message, category]
  );
}

module.exports = { addNotification };
