const Feedback = require("../models/Feedback");
const ExplanationHistory = require("../models/ExplanationHistory");
const { success, created, error, notFound } = require("../utils/responses");
const { isValidUUID } = require("../utils/helpers");

/**
 * POST /api/feedback
 */
const createFeedback = async (req, res, next) => {
  try {
    const { explanationId, rating, feedbackType, comment } = req.body;

    // Validate explanation if provided
    if (explanationId) {
      if (!isValidUUID(explanationId)) {
        return error(res, "Invalid explanation ID", 400);
      }

      const explanation = await ExplanationHistory.findById(explanationId);
      if (!explanation) {
        return notFound(res, "Explanation not found");
      }
    }

    // At least one feedback field required
    if (!rating && !feedbackType && !comment) {
      return error(res, "At least one feedback field is required", 400);
    }

    const feedback = await Feedback.create({
      userId: req.user.id,
      explanationId,
      rating,
      feedbackType,
      comment,
    });

    return created(res, { feedback }, "Feedback submitted");
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createFeedback,
};
