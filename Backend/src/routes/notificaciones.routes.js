const { Router } = require('express');
const controller = require('../controllers/notificaciones.controller');
const requireAuth = require('../middlewares/auth.middleware');

const router = Router();

router.get('/', requireAuth, controller.getAll);

module.exports = router;
