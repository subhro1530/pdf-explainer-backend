const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

/**
 * AI Service for generating explanations
 */
const AIService = {
  /**
   * Generate explanation for highlighted text
   */
  async generateExplanation(paragraph, options = {}) {
    const {
      difficultyMode = "moderate",
      surroundingContext = "",
      previousContext = "",
      followUpAction = null,
    } = options;

    // Build the prompt based on difficulty mode
    const difficultyPrompts = {
      easy: "Explain in very simple terms, as if explaining to a beginner. Use everyday analogies and avoid technical jargon.",
      moderate:
        "Provide a balanced explanation suitable for someone with basic knowledge. Include key concepts clearly.",
      hard: "Provide a detailed, in-depth explanation for advanced readers. Include technical details and nuances.",
    };

    // Build follow-up action prompts
    const followUpPrompts = {
      deeper: "Provide a deeper, more detailed analysis of this text.",
      questions:
        "Generate thought-provoking questions about this text that would help understanding.",
      examples:
        "Provide practical examples that illustrate the concepts in this text.",
      simplify:
        "Simplify this explanation further, making it even more accessible.",
      summarize: "Provide a concise summary of the key points.",
    };

    let prompt = `${difficultyPrompts[difficultyMode] || difficultyPrompts.moderate}\n\n`;

    if (surroundingContext) {
      prompt += `Context: ${surroundingContext}\n\n`;
    }

    if (previousContext) {
      prompt += `Previous explanation context: ${previousContext}\n\n`;
    }

    prompt += `Text to explain:\n"${paragraph}"\n\n`;

    if (followUpAction && followUpPrompts[followUpAction]) {
      prompt += `\n${followUpPrompts[followUpAction]}`;
    } else {
      prompt += `Please provide a clear and helpful explanation of this text.`;
    }

    try {
      // Check if API key is configured
      if (!process.env.GEMINI_API_KEY) {
        return {
          explanation: this.getMockExplanation(paragraph, difficultyMode),
          tokensUsed: 0,
          isMock: true,
        };
      }

      const model = genAI.getGenerativeModel({ model: "gemini-pro" });
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      // Estimate tokens used (rough estimate)
      const tokensUsed = Math.ceil((prompt.length + text.length) / 4);

      return {
        explanation: text,
        tokensUsed,
        isMock: false,
      };
    } catch (error) {
      console.error("AI Service error:", error.message);

      // Return mock response if AI fails
      return {
        explanation: this.getMockExplanation(paragraph, difficultyMode),
        tokensUsed: 0,
        isMock: true,
        error: error.message,
      };
    }
  },

  /**
   * Generate bulk explanations
   */
  async generateBulkExplanations(paragraphs, options = {}) {
    const results = [];

    for (const paragraph of paragraphs) {
      const result = await this.generateExplanation(paragraph, options);
      results.push(result);

      // Rate limiting - small delay between requests
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    return results;
  },

  /**
   * Mock explanation for testing or when AI is unavailable
   */
  getMockExplanation(paragraph, difficultyMode) {
    const truncated =
      paragraph.length > 100 ? paragraph.substring(0, 100) + "..." : paragraph;

    const explanations = {
      easy: `This text discusses: "${truncated}"\n\nIn simple terms, this is explaining a concept that relates to the topic at hand. Think of it like a building block that helps you understand the bigger picture.`,
      moderate: `The passage "${truncated}" presents key concepts that are central to understanding this subject matter. It provides important context and information that builds upon foundational knowledge.`,
      hard: `The text "${truncated}" delves into sophisticated concepts that require careful analysis. This passage touches on nuanced aspects of the subject, requiring consideration of multiple perspectives and underlying theoretical frameworks.`,
    };

    return explanations[difficultyMode] || explanations.moderate;
  },
};

module.exports = AIService;
