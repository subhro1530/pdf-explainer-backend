const User = require("../models/User");
const SubscriptionPlan = require("../models/SubscriptionPlan");
const { success, error, notFound } = require("../utils/responses");
const {
  sanitizeUser,
  getDaysUntilReset,
  getNextMonthStart,
  isNewMonth,
} = require("../utils/helpers");
const EmailService = require("../services/emailService");

/**
 * GET /api/subscriptions/plans
 */
const getPlans = async (req, res, next) => {
  try {
    const plans = await SubscriptionPlan.findAllActive();

    return success(res, {
      plans: plans.map((plan) => ({
        name: plan.name,
        displayName: plan.display_name,
        description: plan.description,
        priceMonthly: parseFloat(plan.price_monthly),
        priceYearly: parseFloat(plan.price_yearly),
        monthlyRequestLimit: plan.monthly_request_limit,
        features: plan.features,
      })),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/subscriptions/upgrade
 */
const upgradePlan = async (req, res, next) => {
  try {
    const { planName, paymentToken } = req.body;

    // Get plan
    const plan = await SubscriptionPlan.findByName(planName);
    if (!plan || !plan.is_active) {
      return notFound(res, "Plan not found");
    }

    // Get current user
    const user = await User.findById(req.user.id);
    if (!user) {
      return notFound(res, "User not found");
    }

    // Check if same plan
    if (user.subscription_tier === planName) {
      return error(res, "Already subscribed to this plan", 400, "SAME_PLAN");
    }

    // TODO: Process payment with paymentToken
    // For now, we'll just update the subscription

    // Calculate end date (1 month from now)
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1);

    // Update user subscription
    const updatedUser = await User.update(user.id, {
      subscriptionTier: planName,
      subscriptionStartDate: new Date(),
      subscriptionEndDate: endDate,
    });

    // Send confirmation email
    EmailService.sendSubscriptionEmail(user.email, plan.display_name).catch(
      (err) => {
        console.error("Failed to send subscription email:", err.message);
      },
    );

    return success(
      res,
      {
        user: sanitizeUser(updatedUser),
        subscription: {
          tier: planName,
          startDate: updatedUser.subscription_start_date,
          endDate: updatedUser.subscription_end_date,
        },
      },
      "Subscription upgraded successfully",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/subscriptions/cancel
 */
const cancelSubscription = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return notFound(res, "User not found");
    }

    if (user.subscription_tier === "free") {
      return error(
        res,
        "No active subscription to cancel",
        400,
        "NO_SUBSCRIPTION",
      );
    }

    // Set end date to end of current billing period
    // For now, subscription stays active until end date, then reverts to free
    const endDate = user.subscription_end_date || new Date();

    // We don't immediately downgrade - just mark when it ends
    // A scheduled job would handle the downgrade

    return success(res, {
      endsAt: endDate,
      message: `Your subscription will end on ${endDate.toISOString().split("T")[0]}. You'll be downgraded to the free plan after that.`,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/subscriptions/check-limit
 */
const checkLimit = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return notFound(res, "User not found");
    }

    // Reset count if new month
    let monthlyCount = user.monthly_request_count;
    if (isNewMonth(user.last_request_reset)) {
      await User.resetMonthlyCount(user.id);
      monthlyCount = 0;
    }

    // Get plan limit
    const plan = await SubscriptionPlan.findByName(user.subscription_tier);
    const monthlyLimit = plan?.monthly_request_limit ?? 20;

    // Enterprise has unlimited (-1)
    const isUnlimited = monthlyLimit === -1;
    const remaining = isUnlimited
      ? -1
      : Math.max(0, monthlyLimit - monthlyCount);
    const canMakeRequest = isUnlimited || remaining > 0;

    return success(res, {
      canMakeRequest,
      remaining: isUnlimited ? "unlimited" : remaining,
      limit: isUnlimited ? "unlimited" : monthlyLimit,
      resetDate: getNextMonthStart().toISOString(),
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getPlans,
  upgradePlan,
  cancelSubscription,
  checkLimit,
};
