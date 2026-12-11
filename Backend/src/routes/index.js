const { Router } = require('express');
const {
  requireAnyModulePermission,
  requireModulePermission,
} = require('../middlewares/auth.middleware');
const authRoutes = require('./auth.routes');
const agendamientoRoutes = require('./agendamiento.routes');
const mecanicosRoutes = require('./mecanicos.routes');
const comprasRoutes = require('./compras.routes');
const detalle_agendamientoRoutes = require('./detalle-agendamiento.routes');
const detalle_compraRoutes = require('./detalle-compra.routes');
const detalle_ventaRoutes = require('./detalle-venta.routes');
const historial_vehiculosRoutes = require('./historial-vehiculos.routes');
const horariosRoutes = require('./horarios.routes');
const marcasRoutes = require('./marcas.routes');
const marcas_repuestoRoutes = require('./marcas-repuesto.routes');
const metodos_pagoRoutes = require('./metodos-pago.routes');
const modelosRoutes = require('./modelos.routes');
const proveedoresRoutes = require('./proveedores.routes');
const repuestosRoutes = require('./repuestos.routes');
const repuesto_fotosRoutes = require('./repuesto-fotos.routes');
const rolesRoutes = require('./roles.routes');
const serviciosRoutes = require('./servicios.routes');
const tipos_vehiculoRoutes = require('./tipos-vehiculo.routes');
const usuariosRoutes = require('./usuarios.routes');
const vehiculosRoutes = require('./vehiculos.routes');
const ventasRoutes = require('./ventas.routes');
const clientesRoutes = require('./clientes.routes');
const liquidacionesRoutes = require('./liquidaciones.routes');
const notificacionesRoutes = require('./notificaciones.routes');
const searchRoutes = require('./search.routes');
const vehicleCatalogRoutes = require('./vehicle-catalog.routes');

const router = Router();

router.use('/auth', authRoutes);
router.use('/agendamiento', requireModulePermission('agendamiento'), agendamientoRoutes);
router.use('/mecanicos', requireModulePermission('mecanicos'), mecanicosRoutes);
router.use('/compras', requireModulePermission('compras'), comprasRoutes);
router.use('/detalle-agendamiento', requireModulePermission('agendamiento'), detalle_agendamientoRoutes);
router.use('/detalle-compra', requireModulePermission('compras'), detalle_compraRoutes);
router.use('/detalle-venta', requireModulePermission('ventas'), detalle_ventaRoutes);
router.use('/historial-vehiculos', requireModulePermission('vehiculos'), historial_vehiculosRoutes);
router.use('/horarios', requireModulePermission('agendamiento'), horariosRoutes);
router.use('/marcas', requireModulePermission('vehiculos'), marcasRoutes);
router.use('/marcas-repuesto', requireModulePermission('repuestos'), marcas_repuestoRoutes);
router.use('/metodos-pago', requireModulePermission('ventas'), metodos_pagoRoutes);
router.use('/modelos', requireModulePermission('vehiculos'), modelosRoutes);
router.use('/proveedores', requireModulePermission('proveedores'), proveedoresRoutes);
router.use('/repuestos', requireModulePermission('repuestos'), repuestosRoutes);
router.use('/repuesto-fotos', requireModulePermission('repuestos'), repuesto_fotosRoutes);
router.use('/roles', requireModulePermission('roles'), rolesRoutes);
router.use('/servicios', requireModulePermission('servicios'), serviciosRoutes);
router.use('/tipos-vehiculo', requireModulePermission('vehiculos'), tipos_vehiculoRoutes);
router.use('/usuarios', requireModulePermission('usuarios'), usuariosRoutes);
router.use('/vehiculos', requireModulePermission('vehiculos'), vehiculosRoutes);
router.use('/ventas', requireModulePermission('ventas'), ventasRoutes);
router.use('/clientes', requireModulePermission('clientes'), clientesRoutes);
router.use('/liquidaciones', requireModulePermission('ganancias'), liquidacionesRoutes);
router.use('/notificaciones', requireModulePermission('configuracion'), notificacionesRoutes);
router.use('/busqueda', requireAnyModulePermission('ver'), searchRoutes);
router.use('/catalogo-vehiculos', requireModulePermission('vehiculos'), vehicleCatalogRoutes);

module.exports = router;
