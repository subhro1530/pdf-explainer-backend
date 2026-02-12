const { forbidden } = require("../utils/responses");
const { ROLES } = require("../config/constants");

/**
 * Require admin role
 */
const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return forbidden(res, "Authentication required");
  }

  if (req.user.role !== ROLES.ADMIN) {
    return forbidden(res, "Admin access required");
  }

  next();
};

/**
 * Require specific roles
 */
const requireRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return forbidden(res, "Authentication required");
    }

    if (!roles.includes(req.user.role)) {
      return forbidden(res, "Access denied");
    }

    next();
  };
};

module.exports = {
  requireAdmin,
  requireRoles,
};
