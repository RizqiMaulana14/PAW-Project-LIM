// Middleware autentikasi JWT (HttpOnly Cookie) dan otorisasi RBAC
import jwt from 'jsonwebtoken';
import { authConfig } from '../config/auth.js';
import { ROLES, hasPermission, getRolePermissions } from '../config/rbac.js';

// Ekstrak user dari HttpOnly cookie atau header Authorization
export function extractUser(req, res, next) {
  const cookieToken = req.cookies?.[authConfig.cookieName];
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const token = cookieToken || bearerToken;

  if (!token) {
    req.user = null;
    res.locals.currentUser = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, authConfig.jwtSecret);
    req.user = {
      ...decoded,
      permissions: getRolePermissions(decoded.role)
    };
    res.locals.currentUser = req.user;
  } catch (err) {
    res.clearCookie(authConfig.cookieName);
    req.user = null;
    res.locals.currentUser = null;
  }

  next();
}

// Wajib login untuk mengakses halaman atau API
export function requireAuth(req, res, next) {
  if (!req.user) {
    if (req.originalUrl.startsWith('/api')) {
      return res.status(401).json({
        status: 'error',
        code: 401,
        message: 'Autentikasi diperlukan. Silakan login terlebih dahulu.'
      });
    }
    return res.redirect('/login');
  }

  next();
}

// Otorisasi berdasarkan permission RBAC
export function authorize(...requiredPermissions) {
  return (req, res, next) => {
    if (!req.user) {
      if (req.originalUrl.startsWith('/api')) {
        return res.status(401).json({
          status: 'error',
          code: 401,
          message: 'Autentikasi diperlukan.'
        });
      }
      return res.redirect('/login');
    }

    const allowed = requiredPermissions.every((perm) => hasPermission(req.user.role, perm));
    if (!allowed) {
      if (req.originalUrl.startsWith('/api')) {
        return res.status(403).json({
          status: 'error',
          code: 403,
          message: 'Akses ditolak. Anda tidak memiliki hak akses untuk fitur ini.'
        });
      }
      return res.redirect(req.user.role === ROLES.PUSTAKAWAN ? '/admin' : '/katalog');
    }

    next();
  };
}

export default {
  extractUser,
  requireAuth,
  authorize
};
