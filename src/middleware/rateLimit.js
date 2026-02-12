const User = require("../models/User");
const SubscriptionPlan = require("../models/SubscriptionPlan");
const { tooManyRequests, error } = require("../utils/responses");
const {
  isNewMonth,
  getDaysUntilReset,
  getNextMonthStart,
} = require("../utils/helpers");
const { SUBSCRIPTION_TIERS } = require("../config/constants");

/**
 * Check if user has remaining requests in their plan
 */
const checkRequestLimit = async (req, res, next) => {
  try {
    if (!req.user) {
      return error(res, "Authentication required", 401);
    }

    const user = req.user;

    // Check if we need to reset monthly count (new month)
    if (isNewMonth(user.last_request_reset)) {
      await User.resetMonthlyCount(user.id);
      user.monthly_request_count = 0;
    }

    // Get plan limit
    const plan = await SubscriptionPlan.findByName(user.subscription_tier);
    const monthlyLimit = plan?.monthly_request_limit ?? 20;

    // Enterprise users have unlimited requests (limit = -1)
    if (monthlyLimit === -1) {
      req.requestLimit = {
        canMakeRequest: true,
        remaining: -1,
        limit: -1,
        unlimited: true,
      };
      return next();
    }

    // Check if user has remaining requests
    const remaining = monthlyLimit - user.monthly_request_count;

    if (remaining <= 0) {
      const resetDate = getNextMonthStart().toISOString();
      return tooManyRequests(
        res,
        `Monthly request limit reached. Resets on ${resetDate.split("T")[0]}. Upgrade your plan for more requests.`,
      );
    }

    // Attach limit info to request
    req.requestLimit = {
      canMakeRequest: true,
      remaining,
      limit: monthlyLimit,
      unlimited: false,
    };

    next();
  } catch (err) {
    console.error("Rate limit middleware error:", err);
    next(err);
  }
};

/**
 * Check subscription tier for feature access
 */
const requireTier = (...allowedTiers) => {
  return (req, res, next) => {
    if (!req.user) {
      return error(res, "Authentication required", 401);
    }

    const userTier = req.user.subscription_tier;

    // Define tier hierarchy
    const tierHierarchy = {
      [SUBSCRIPTION_TIERS.FREE]: 0,
      [SUBSCRIPTION_TIERS.STARTER]: 1,
      [SUBSCRIPTION_TIERS.PRO]: 2,
      [SUBSCRIPTION_TIERS.ENTERPRISE]: 3,
    };

    // Get minimum required tier level
    const minRequiredLevel = Math.min(
      ...allowedTiers.map((tier) => tierHierarchy[tier] || 0),
    );
    const userLevel = tierHierarchy[userTier] || 0;

    if (userLevel < minRequiredLevel) {
      return error(
        res,
        `This feature requires ${allowedTiers.join(" or ")} subscription. Please upgrade your plan.`,
        403,
        "TIER_REQUIRED",
      );
    }

    next();
  };
};

/**
 * Increment user's request count after successful explanation
 */
const incrementRequestCount = async (req, res, next) => {
  // This should be called after the explanation is successful
  if (req.user && !req.requestLimit?.unlimited) {
    try {
      await User.incrementRequestCount(req.user.id);
    } catch (err) {
      console.error("Failed to increment request count:", err);
    }
  }
  next();
};

module.exports = {
  checkRequestLimit,
  requireTier,
  incrementRequestCount,
};
