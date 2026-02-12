const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Bookmark = require("../models/Bookmark");
const PdfSession = require("../models/PdfSession");
const SubscriptionPlan = require("../models/SubscriptionPlan");
const { BCRYPT_ROUNDS } = require("../config/constants");
const { success, error, notFound } = require("../utils/responses");
const {
  sanitizeUser,
  getDaysUntilReset,
  isNewMonth,
} = require("../utils/helpers");

/**
 * GET /api/users/profile
 */
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return notFound(res, "User not found");
    }

    // Get plan details
    const plan = await SubscriptionPlan.findByName(user.subscription_tier);

    return success(res, {
      user: {
        ...sanitizeUser(user),
        plan: plan
          ? {
              name: plan.name,
              displayName: plan.display_name,
              monthlyRequestLimit: plan.monthly_request_limit,
              features: plan.features,
            }
          : null,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/users/profile
 */
const updateProfile = async (req, res, next) => {
  try {
    const { fullName, avatarUrl } = req.body;
    const updates = {};

    if (fullName !== undefined) updates.fullName = fullName;
    if (avatarUrl !== undefined) updates.avatarUrl = avatarUrl;

    const user = await User.update(req.user.id, updates);
    if (!user) {
      return notFound(res, "User not found");
    }

    return success(res, { user: sanitizeUser(user) }, "Profile updated");
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/users/change-password
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Get user with password hash
    const user = await User.findById(req.user.id);
    if (!user) {
      return notFound(res, "User not found");
    }

    // Verify current password
    const isValid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isValid) {
      return error(
        res,
        "Current password is incorrect",
        400,
        "INVALID_PASSWORD",
      );
    }

    // Hash new password
    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

    // Update password
    await User.update(user.id, { passwordHash });

    return success(res, {}, "Password changed successfully");
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/users/account
 */
const deleteAccount = async (req, res, next) => {
  try {
    const { password } = req.body;

    // Get user with password hash
    const user = await User.findById(req.user.id);
    if (!user) {
      return notFound(res, "User not found");
    }

    // Verify password
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return error(res, "Password is incorrect", 400, "INVALID_PASSWORD");
    }

    // Delete user (cascades to related records)
    await User.delete(user.id);

    return success(res, {}, "Account deleted successfully");
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/users/usage-stats
 */
const getUsageStats = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return notFound(res, "User not found");
    }

    // Reset monthly count if new month
    let monthlyRequestsUsed = user.monthly_request_count;
    if (isNewMonth(user.last_request_reset)) {
      await User.resetMonthlyCount(user.id);
      monthlyRequestsUsed = 0;
    }

    // Get plan limit
    const plan = await SubscriptionPlan.findByName(user.subscription_tier);
    const monthlyLimit = plan?.monthly_request_limit ?? 20;

    // Get counts
    const bookmarksCount = await Bookmark.countByUser(user.id);
    const pdfsProcessed = await PdfSession.countByUser(user.id);

    return success(res, {
      stats: {
        monthlyRequestsUsed,
        monthlyRequestsLimit: monthlyLimit,
        totalRequestsAllTime: user.total_request_count,
        currentPlan: user.subscription_tier,
        daysUntilReset: getDaysUntilReset(),
        bookmarksCount,
        pdfsProcessed,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  deleteAccount,
  getUsageStats,
};
