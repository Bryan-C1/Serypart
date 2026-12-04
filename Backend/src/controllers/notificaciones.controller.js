const NotificacionesModel = require('../models/notificaciones.model');

async function getAll(req, res, next) {
  try {
    res.json(await NotificacionesModel.getAll());
  } catch (error) {
    next(error);
  }
}

module.exports = { getAll };
