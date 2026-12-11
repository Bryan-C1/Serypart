import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AdminLayout } from "./features/admin/layout/AdminLayout";
import { ModulePermissionRoute } from "./features/admin/layout/ModulePermissionRoute";
import Login from "./features/auth/pages/Login";
import Registro from "./features/auth/pages/Registro";
import RecuperarPassword from "./features/auth/pages/RecuperarPassword";

import Landing from "./features/landing/pages/Landing";

import Dashboard from "./features/admin/dashboard/pages/DashboardPage";
import Clientes from "./features/admin/clientes/pages/ClientesPage";
import Vehiculos from "./features/admin/vehiculos/pages/VehiculosPage";
import Servicios from "./features/admin/servicios/pages/ServiciosPage";
import Mecanicos from "./features/admin/mecanicos/pages/MecanicosPage";
import Agendamiento from "./features/admin/agendamiento/pages/AgendamientoPage";
import Repuestos from "./features/admin/repuestos/pages/RepuestosPage";
import Proveedores from "./features/admin/proveedores/pages/ProveedoresPage";
import Ventas from "./features/admin/ventas/pages/VentasPage";
import Compras from "./features/admin/compras/pages/ComprasPage";
import Ganancias from "./features/admin/ganancias/pages/GananciasPage";
import RolesPage from "./features/admin/Roles/Pages/RolesPage";
import UsuariosPage from "./features/admin/Usuarios/Pages/UsuariosPage";
import NotificacionesPage from "./features/admin/notifications/pages/NotificacionesPage";
import SearchResultsPage from "./features/admin/global-search/pages/SearchResultsPage";
import SearchDetailPage from "./features/admin/global-search/pages/SearchDetailPage";

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/recuperar-password" element={<RecuperarPassword />} />

        <Route element={<AdminLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/clientes" element={<ModulePermissionRoute module="clientes"><Clientes /></ModulePermissionRoute>} />
          <Route path="/vehiculos" element={<ModulePermissionRoute module="vehiculos"><Vehiculos /></ModulePermissionRoute>} />
          <Route path="/servicios" element={<ModulePermissionRoute module="servicios"><Servicios /></ModulePermissionRoute>} />
          <Route path="/mecanicos" element={<ModulePermissionRoute module="mecanicos"><Mecanicos /></ModulePermissionRoute>} />
          <Route path="/agendamiento" element={<ModulePermissionRoute module="agendamiento"><Agendamiento /></ModulePermissionRoute>} />
          <Route path="/repuestos" element={<ModulePermissionRoute module="repuestos"><Repuestos /></ModulePermissionRoute>} />
          <Route path="/proveedores" element={<ModulePermissionRoute module="proveedores"><Proveedores /></ModulePermissionRoute>} />
          <Route path="/ventas" element={<ModulePermissionRoute module="ventas"><Ventas /></ModulePermissionRoute>} />
          <Route path="/compras" element={<ModulePermissionRoute module="compras"><Compras /></ModulePermissionRoute>} />
          <Route path="/ganancias" element={<ModulePermissionRoute module="ganancias"><Ganancias /></ModulePermissionRoute>} />
          <Route path="/roles" element={<ModulePermissionRoute module="roles"><RolesPage /></ModulePermissionRoute>} />
          <Route path="/usuarios" element={<ModulePermissionRoute module="usuarios"><UsuariosPage /></ModulePermissionRoute>} />
          <Route path="/notificaciones" element={<ModulePermissionRoute module="configuracion"><NotificacionesPage /></ModulePermissionRoute>} />
          <Route path="/busqueda" element={<ModulePermissionRoute module={["clientes", "vehiculos", "servicios", "repuestos", "proveedores", "mecanicos", "agendamiento", "ventas", "compras"]}><SearchResultsPage /></ModulePermissionRoute>} />
          <Route path="/busqueda/detalle/:type/:id" element={<ModulePermissionRoute module={["clientes", "vehiculos", "servicios", "repuestos", "proveedores", "mecanicos", "agendamiento", "ventas", "compras"]}><SearchDetailPage /></ModulePermissionRoute>} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}