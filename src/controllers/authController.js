const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const RefreshToken = require("../models/RefreshToken");
const jwtConfig = require("../config/jwt");
const {
  BCRYPT_ROUNDS,
  PASSWORD_RESET_EXPIRY,
  EMAIL_VERIFICATION_EXPIRY,
  ROLES,
} = require("../config/constants");
const { success, error, created } = require("../utils/responses");
const { generateToken, sanitizeUser } = require("../utils/helpers");
const EmailService = require("../services/emailService");

/**
 * Generate access token
 */
const generateAccessToken = (user) => {
  return jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    jwtConfig.accessToken.secret,
    { expiresIn: jwtConfig.accessToken.expiresIn },
  );
};

/**
 * Generate refresh token and save to database
 */
const generateRefreshToken = async (user) => {
  const token = generateToken(64);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

  await RefreshToken.create(user.id, token, expiresAt);
  return token;
};

/**
 * POST /api/auth/register
 */
const register = async (req, res, next) => {
  try {
    const { email, password, fullName, role, adminPassphrase } = req.body;

    // Check if user exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return error(res, "Email already registered", 409, "EMAIL_EXISTS");
    }

    // Validate admin registration
    let userRole = ROLES.USER;
    if (role === ROLES.ADMIN) {
      if (adminPassphrase !== process.env.ADMIN_PASSPHRASE) {
        return error(
          res,
          "Invalid admin passphrase",
          403,
          "INVALID_PASSPHRASE",
        );
      }
      userRole = ROLES.ADMIN;
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    // Generate verification token
    const verificationToken = generateToken(32);

    // Create user
    const user = await User.create({
      email,
      passwordHash,
      fullName,
      role: userRole,
      verificationToken,
    });

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = await generateRefreshToken(user);

    // Send verification email (async, don't wait)
    EmailService.sendVerificationEmail(email, verificationToken).catch(
      (err) => {
        console.error("Failed to send verification email:", err.message);
      },
    );

    return created(
      res,
      {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.full_name,
          role: user.role,
          subscriptionTier: user.subscription_tier,
        },
        token: accessToken,
        refreshToken,
      },
      "Registration successful",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find user
    const user = await User.findByEmail(email);
    if (!user) {
      return error(
        res,
        "Invalid email or password",
        401,
        "INVALID_CREDENTIALS",
      );
    }

    // Check password
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return error(
        res,
        "Invalid email or password",
        401,
        "INVALID_CREDENTIALS",
      );
    }

    // Check user status
    if (user.status !== "active") {
      return error(
        res,
        `Account is ${user.status}. Please contact support.`,
        403,
        "ACCOUNT_INACTIVE",
      );
    }

    // Update last login
    await User.updateLastLogin(user.id);

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = await generateRefreshToken(user);

    return success(res, {
      user: sanitizeUser(user),
      token: accessToken,
      refreshToken,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/logout
 */
const logout = async (req, res, next) => {
  try {
    // Delete all refresh tokens for user
    if (req.user) {
      await RefreshToken.deleteByUser(req.user.id);
    }

    return success(res, {}, "Logged out successfully");
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/refresh-token
 */
const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;

    // Find and validate refresh token
    const tokenRecord = await RefreshToken.findByToken(token);
    if (!tokenRecord) {
      return error(
        res,
        "Invalid or expired refresh token",
        401,
        "INVALID_TOKEN",
      );
    }

    // Check user status
    if (tokenRecord.status !== "active") {
      await RefreshToken.delete(token);
      return error(res, "Account is not active", 403, "ACCOUNT_INACTIVE");
    }

    // Generate new tokens
    const user = {
      id: tokenRecord.user_id,
      email: tokenRecord.email,
      role: tokenRecord.role,
    };
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = await generateRefreshToken(user);

    // Delete old refresh token
    await RefreshToken.delete(token);

    return success(res, {
      token: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/forgot-password
 */
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    // Find user
    const user = await User.findByEmail(email);

    // Always return success (don't reveal if email exists)
    if (!user) {
      return success(
        res,
        {},
        "If an account exists, a reset email has been sent",
      );
    }

    // Generate reset token
    const resetToken = generateToken(32);
    const resetExpires = new Date(Date.now() + PASSWORD_RESET_EXPIRY);

    // Save token to user
    await User.update(user.id, {
      resetPasswordToken: resetToken,
      resetPasswordExpires: resetExpires,
    });

    // Send reset email
    await EmailService.sendPasswordResetEmail(email, resetToken);

    return success(
      res,
      {},
      "If an account exists, a reset email has been sent",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/reset-password
 */
const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;

    // Find user by reset token
    const user = await User.findByResetToken(token);
    if (!user) {
      return error(res, "Invalid or expired reset token", 400, "INVALID_TOKEN");
    }

    // Hash new password
    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

    // Update password and clear reset token
    await User.update(user.id, {
      passwordHash,
      resetPasswordToken: null,
      resetPasswordExpires: null,
    });

    // Invalidate all refresh tokens
    await RefreshToken.deleteByUser(user.id);

    return success(res, {}, "Password reset successful");
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/auth/verify-email/:token
 */
const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.params;

    // Find user by verification token
    const user = await User.findByVerificationToken(token);
    if (!user) {
      return error(
        res,
        "Invalid or expired verification token",
        400,
        "INVALID_TOKEN",
      );
    }

    // Update user
    await User.update(user.id, {
      emailVerified: true,
      verificationToken: null,
    });

    return success(res, {}, "Email verified successfully");
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/auth/me
 */
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return error(res, "User not found", 404, "USER_NOT_FOUND");
    }

    return success(res, { user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  logout,
  refreshToken,
  forgotPassword,
  resetPassword,
  verifyEmail,
  getMe,
};
