const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { getJwtSecret } = require('../config/jwt-secret');
const {
  getRolePermissions,
  isAdministratorAccount,
  moduleKeys,
} = require('../utils/rolePermissions');

function authenticate(req, res, next) {
  if (req.user) return true;

  let secret;
  try {
    secret = getJwtSecret();
  } catch (error) {
    next(error);
    return false;
  }

  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    res.status(401).json({ message: 'Token no proporcionado' });
    return false;
  }

  try {
    const payload = jwt.verify(token, secret);
    req.user = payload;
    return true;
  } catch (err) {
    res.status(401).json({ message: 'Token inválido o expirado' });
    return false;
  }
}

function requireAuth(req, res, next) {
  if (authenticate(req, res, next)) next();
}

function requestAction(method) {
  return {
    GET: 'ver',
    HEAD: 'ver',
    POST: 'crear',
    PUT: 'editar',
    PATCH: 'editar',
    DELETE: 'eliminar',
  }[method];
}

async function loadRolePermissions(req) {
  if (!req.user.id_rol) {
    return getRolePermissions(null, null, req.user.email);
  }

  const [rows] = await pool.query(
    "SELECT nombre, permisos FROM roles WHERE id_rol = ? AND estado = 'activo'",
    [req.user.id_rol]
  );
  return getRolePermissions(rows[0]?.nombre, rows[0]?.permisos, req.user.email);
}

function requireModulePermission(moduleKey) {
  return requireResolvedPermission(() => moduleKey);
}

function requireResourcePermission(resolveModuleKey) {
  return requireResolvedPermission(resolveModuleKey);
}

function requireResolvedPermission(resolveModuleKey) {
  return async function checkModulePermission(req, res, next) {
    if (!authenticate(req, res, next)) return;

    const moduleKey = resolveModuleKey(req);
    const action = requestAction(req.method);

    if (!action) {
      return res.status(405).json({ message: 'Método no permitido' });
    }

    if (!req.user.id_rol && !isAdministratorAccount(req.user.email)) {
      return res.status(403).json({ message: `No tienes permiso para ${action} en el módulo ${moduleKey}.` });
    }

    try {
      const permissions = await loadRolePermissions(req);
      req.rolePermissions = permissions;
      const allowed = permissions[moduleKey]?.[action] === true;
      const canViewRolesForUserManagement = moduleKey === 'roles'
        && action === 'ver'
        && ['ver', 'crear', 'editar'].some((userAction) => permissions.usuarios?.[userAction] === true);

      if (!allowed && !canViewRolesForUserManagement) {
        return res.status(403).json({ message: `No tienes permiso para ${action} en el módulo ${moduleKey}.` });
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}

function requireAnyModulePermission(action = 'ver') {
  return async function checkAnyModulePermission(req, res, next) {
    if (!authenticate(req, res, next)) return;

    try {
      const permissions = await loadRolePermissions(req);
      req.rolePermissions = permissions;
      const allowed = moduleKeys.some((moduleKey) => permissions[moduleKey]?.[action] === true);
      if (!allowed) {
        return res.status(403).json({ message: `No tienes permiso para ${action} en ningún módulo.` });
      }
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

module.exports = requireAuth;
module.exports.requireModulePermission = requireModulePermission;
module.exports.requireAnyModulePermission = requireAnyModulePermission;
module.exports.requireResourcePermission = requireResourcePermission;
