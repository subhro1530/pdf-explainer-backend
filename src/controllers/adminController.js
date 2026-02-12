const User = require("../models/User");
const AdminLog = require("../models/AdminLog");
const UsageLog = require("../models/UsageLog");
const Feedback = require("../models/Feedback");
const { success, error, notFound, paginated } = require("../utils/responses");
const {
  getPagination,
  buildPaginationResponse,
  getClientIp,
  sanitizeUser,
  isValidUUID,
} = require("../utils/helpers");

/**
 * GET /api/admin/users
 */
const getUsers = async (req, res, next) => {
  try {
    const { page, limit } = getPagination(req.query.page, req.query.limit);
    const { role, status, search, sortBy, order } = req.query;

    const result = await User.findAll({
      page,
      limit,
      role,
      status,
      search,
      sortBy,
      order,
    });

    return paginated(
      res,
      { users: result.users },
      buildPaginationResponse(page, limit, result.total),
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/users/:id
 */
const getUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidUUID(id)) {
      return error(res, "Invalid user ID", 400);
    }

    const user = await User.findById(id);
    if (!user) {
      return notFound(res, "User not found");
    }

    return success(res, { user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/admin/users/:id/status
 */
const updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!isValidUUID(id)) {
      return error(res, "Invalid user ID", 400);
    }

    const user = await User.findById(id);
    if (!user) {
      return notFound(res, "User not found");
    }

    // Prevent admin from changing their own status
    if (id === req.user.id) {
      return error(res, "Cannot change your own status", 400);
    }

    const updatedUser = await User.update(id, { status });

    // Log admin action
    await AdminLog.create({
      adminId: req.user.id,
      action: "UPDATE_USER_STATUS",
      targetUserId: id,
      details: { oldStatus: user.status, newStatus: status },
      ipAddress: getClientIp(req),
    });

    return success(
      res,
      { user: sanitizeUser(updatedUser) },
      "User status updated",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/admin/users/:id/subscription
 */
const updateUserSubscription = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { subscriptionTier, endDate } = req.body;

    if (!isValidUUID(id)) {
      return error(res, "Invalid user ID", 400);
    }

    const user = await User.findById(id);
    if (!user) {
      return notFound(res, "User not found");
    }

    const updates = { subscriptionTier };
    if (endDate) {
      updates.subscriptionEndDate = new Date(endDate);
      updates.subscriptionStartDate = new Date();
    }

    const updatedUser = await User.update(id, updates);

    // Log admin action
    await AdminLog.create({
      adminId: req.user.id,
      action: "UPDATE_USER_SUBSCRIPTION",
      targetUserId: id,
      details: {
        oldTier: user.subscription_tier,
        newTier: subscriptionTier,
        endDate,
      },
      ipAddress: getClientIp(req),
    });

    return success(
      res,
      { user: sanitizeUser(updatedUser) },
      "User subscription updated",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/admin/users/:id/role
 */
const updateUserRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!isValidUUID(id)) {
      return error(res, "Invalid user ID", 400);
    }

    const user = await User.findById(id);
    if (!user) {
      return notFound(res, "User not found");
    }

    // Prevent admin from changing their own role
    if (id === req.user.id) {
      return error(res, "Cannot change your own role", 400);
    }

    const updatedUser = await User.update(id, { role });

    // Log admin action
    await AdminLog.create({
      adminId: req.user.id,
      action: "UPDATE_USER_ROLE",
      targetUserId: id,
      details: { oldRole: user.role, newRole: role },
      ipAddress: getClientIp(req),
    });

    return success(
      res,
      { user: sanitizeUser(updatedUser) },
      "User role updated",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/admin/users/:id
 */
const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidUUID(id)) {
      return error(res, "Invalid user ID", 400);
    }

    const user = await User.findById(id);
    if (!user) {
      return notFound(res, "User not found");
    }

    // Prevent admin from deleting themselves
    if (id === req.user.id) {
      return error(res, "Cannot delete your own account", 400);
    }

    await User.delete(id);

    // Log admin action
    await AdminLog.create({
      adminId: req.user.id,
      action: "DELETE_USER",
      targetUserId: id,
      details: { email: user.email },
      ipAddress: getClientIp(req),
    });

    return success(res, {}, "User deleted");
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/stats/overview
 */
const getOverviewStats = async (req, res, next) => {
  try {
    const now = new Date();
    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    // User counts
    const usersByPlan = await User.countBySubscription();
    const usersByStatus = await User.countByStatus();
    const totalUsers = Object.values(usersByPlan).reduce((a, b) => a + b, 0);
    const activeUsers = usersByStatus.active || 0;

    // New users
    const newUsersToday = await User.countNewUsers(todayStart, now);
    const newUsersThisMonth = await User.countNewUsers(monthStart, now);

    // Requests
    const totalRequests = await UsageLog.getTotalCount();
    const requestsToday = await UsageLog.getTodayCount();

    // Revenue (estimate based on subscriptions)
    const planPrices = {
      free: 0,
      starter: 9.99,
      pro: 19.99,
      enterprise: 49.99,
    };
    const monthlyRevenue = Object.entries(usersByPlan).reduce(
      (total, [plan, count]) => {
        return total + (planPrices[plan] || 0) * count;
      },
      0,
    );

    return success(res, {
      stats: {
        totalUsers,
        activeUsers,
        newUsersToday,
        newUsersThisMonth,
        totalRequests,
        requestsToday,
        revenue: {
          monthly: Math.round(monthlyRevenue * 100) / 100,
          yearly: Math.round(monthlyRevenue * 12 * 100) / 100,
        },
        usersByPlan,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/stats/usage
 */
const getUsageStats = async (req, res, next) => {
  try {
    const { startDate, endDate, groupBy = "day" } = req.query;

    // Default to last 30 days
    const end = endDate ? new Date(endDate) : new Date();
    const start = startDate
      ? new Date(startDate)
      : new Date(end - 30 * 24 * 60 * 60 * 1000);

    const stats = await UsageLog.getStats({
      startDate: start,
      endDate: end,
      groupBy,
    });

    return success(res, { stats, startDate: start, endDate: end, groupBy });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/logs
 */
const getAdminLogs = async (req, res, next) => {
  try {
    const { page, limit } = getPagination(req.query.page, req.query.limit);
    const { action } = req.query;

    const result = await AdminLog.findAll({
      page,
      limit,
      action,
    });

    return paginated(
      res,
      { logs: result.logs },
      buildPaginationResponse(page, limit, result.total),
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/feedback
 */
const getFeedback = async (req, res, next) => {
  try {
    const { page, limit } = getPagination(req.query.page, req.query.limit);
    const { rating, feedbackType } = req.query;

    const result = await Feedback.findAll({
      page,
      limit,
      rating: rating ? parseInt(rating) : undefined,
      feedbackType,
    });

    // Get stats
    const stats = await Feedback.getAverageRating();
    const distribution = await Feedback.getRatingDistribution();

    return paginated(
      res,
      {
        feedback: result.feedback,
        stats: {
          ...stats,
          distribution,
        },
      },
      buildPaginationResponse(page, limit, result.total),
    );
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getUsers,
  getUser,
  updateUserStatus,
  updateUserSubscription,
  updateUserRole,
  deleteUser,
  getOverviewStats,
  getUsageStats,
  getAdminLogs,
  getFeedback,
};
