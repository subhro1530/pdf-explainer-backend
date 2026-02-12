const User = require("../models/User");
const ExplanationHistory = require("../models/ExplanationHistory");
const AIService = require("../services/aiService");
const { success, error, paginated } = require("../utils/responses");
const { getPagination, buildPaginationResponse } = require("../utils/helpers");
const { SUBSCRIPTION_TIERS } = require("../config/constants");

/**
 * POST /api/explain
 */
const explain = async (req, res, next) => {
  try {
    const { paragraph, options = {} } = req.body;
    const user = req.user;

    // Generate explanation
    const result = await AIService.generateExplanation(paragraph, options);

    // Save to history
    await ExplanationHistory.create({
      userId: user.id,
      pdfSessionId: options.pdfSessionId || null,
      highlightedText: paragraph,
      surroundingContext: options.surroundingContext,
      explanation: result.explanation,
      difficultyMode: options.difficultyMode || "moderate",
      pageNumber: options.pageNumber,
      tokensUsed: result.tokensUsed,
    });

    // Increment request count (after successful explanation)
    await User.incrementRequestCount(user.id);

    return success(res, {
      explanation: result.explanation,
      tokensUsed: result.tokensUsed,
      isMock: result.isMock || false,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/explain/bulk
 * Pro/Enterprise only
 */
const bulkExplain = async (req, res, next) => {
  try {
    const { paragraphs, options = {} } = req.body;
    const user = req.user;

    // Check tier
    if (
      ![SUBSCRIPTION_TIERS.PRO, SUBSCRIPTION_TIERS.ENTERPRISE].includes(
        user.subscription_tier,
      )
    ) {
      return error(
        res,
        "Bulk explanations require Pro or Enterprise subscription",
        403,
        "TIER_REQUIRED",
      );
    }

    // Limit number of paragraphs
    if (paragraphs.length > 10) {
      return error(res, "Maximum 10 paragraphs per bulk request", 400);
    }

    // Generate explanations
    const results = await AIService.generateBulkExplanations(
      paragraphs,
      options,
    );

    // Save to history and count requests
    let totalTokens = 0;
    for (let i = 0; i < paragraphs.length; i++) {
      await ExplanationHistory.create({
        userId: user.id,
        pdfSessionId: options.pdfSessionId || null,
        highlightedText: paragraphs[i],
        explanation: results[i].explanation,
        difficultyMode: options.difficultyMode || "moderate",
        tokensUsed: results[i].tokensUsed,
      });
      totalTokens += results[i].tokensUsed;
    }

    // Increment request count for each explanation
    for (let i = 0; i < paragraphs.length; i++) {
      await User.incrementRequestCount(user.id);
    }

    return success(res, {
      explanations: results.map((r) => ({
        explanation: r.explanation,
        tokensUsed: r.tokensUsed,
      })),
      totalTokens,
      count: paragraphs.length,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/explain/history
 */
const getHistory = async (req, res, next) => {
  try {
    const { page, limit } = getPagination(req.query.page, req.query.limit);
    const { pdfSessionId } = req.query;

    const result = await ExplanationHistory.findByUser({
      userId: req.user.id,
      page,
      limit,
      pdfSessionId,
    });

    return paginated(
      res,
      { history: result.history },
      buildPaginationResponse(page, limit, result.total),
    );
  } catch (err) {
    next(err);
  }
};

module.exports = {
  explain,
  bulkExplain,
  getHistory,
};
