const { Router } = require('express');
const controller = require('../controllers/liquidaciones.controller');
const requireAuth = require('../middlewares/auth.middleware');

const router = Router();

router.get('/resumen', requireAuth, controller.getResumen);

module.exports = router;
