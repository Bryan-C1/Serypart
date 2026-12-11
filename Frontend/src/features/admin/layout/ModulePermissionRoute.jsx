import { Navigate, useLocation } from "react-router-dom";
import { hasPermission } from "../../../shared/utils/currentUser";

export function ModulePermissionRoute({ module, children }) {
  const location = useLocation();
  const allowed = Array.isArray(module)
    ? module.some((moduleKey) => hasPermission(moduleKey))
    : hasPermission(module);

  if (!allowed) {
    return <Navigate to="/dashboard" state={{ from: location }} replace />;
  }

  return children;
}
