const jwt = require("jsonwebtoken");
const jwtConfig = require("../config/jwt");
const User = require("../models/User");
const { unauthorized, forbidden } = require("../utils/responses");
const { USER_STATUS } = require("../config/constants");

/**
 * Authenticate user from JWT token
 */
const authenticate = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return unauthorized(res, "No token provided");
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      return unauthorized(res, "No token provided");
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, jwtConfig.accessToken.secret);
    } catch (err) {
      if (err.name === "TokenExpiredError") {
        return unauthorized(res, "Token expired");
      }
      return unauthorized(res, "Invalid token");
    }

    // Get user from database
    const user = await User.findById(decoded.userId);
    if (!user) {
      return unauthorized(res, "User not found");
    }

    // Check user status
    if (user.status !== USER_STATUS.ACTIVE) {
      if (user.status === USER_STATUS.SUSPENDED) {
        return forbidden(res, "Account suspended. Please contact support.");
      }
      if (user.status === USER_STATUS.BANNED) {
        return forbidden(res, "Account banned.");
      }
      return forbidden(res, "Account not active");
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    return unauthorized(res, "Authentication failed");
  }
};

/**
 * Optional authentication - doesn't fail if no token
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next();
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      return next();
    }

    try {
      const decoded = jwt.verify(token, jwtConfig.accessToken.secret);
      const user = await User.findById(decoded.userId);
      if (user && user.status === USER_STATUS.ACTIVE) {
        req.user = user;
      }
    } catch (err) {
      // Ignore token errors for optional auth
    }

    next();
  } catch (error) {
    next();
  }
};

module.exports = {
  authenticate,
  optionalAuth,
};
