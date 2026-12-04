const LiquidacionesModel = require('../models/liquidaciones.model');

async function getResumen(req, res, next) {
  try {
    res.json(await LiquidacionesModel.getResumen(req.query.desde, req.query.hasta));
  } catch (err) { next(err); }
}

module.exports = { getResumen };
