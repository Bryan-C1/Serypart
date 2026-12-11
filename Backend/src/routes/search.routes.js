const { Router } = require('express');
const controller = require('../controllers/search.controller');
const requireAuth = require('../middlewares/auth.middleware');
const requireModulePermission = requireAuth.requireModulePermission;
const requireResourcePermission = requireAuth.requireResourcePermission;

const router = Router();
const moduleBySearchType = {
  clientes: 'clientes',
  vehiculos: 'vehiculos',
  servicios: 'servicios',
  repuestos: 'repuestos',
  proveedores: 'proveedores',
  mecanicos: 'mecanicos',
  citas: 'agendamiento',
  ventas: 'ventas',
  compras: 'compras',
};

router.get('/', requireAuth, controller.search);
router.get('/clientes/:id', requireModulePermission('clientes'), requireAuth, controller.getClientDetails);
router.get(
  '/:type/:id',
  requireResourcePermission((req) => moduleBySearchType[req.params.type]),
  requireAuth,
  controller.getEntityDetails
);

module.exports = router;
