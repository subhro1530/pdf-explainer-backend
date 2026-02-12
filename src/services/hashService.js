const crypto = require("crypto");
const CryptoJS = require("crypto-js");

/**
 * Hash Service for generating hashes
 */
const HashService = {
  /**
   * Generate SHA-256 hash for a buffer (file contents)
   */
  hashBuffer(buffer) {
    return crypto.createHash("sha256").update(buffer).digest("hex");
  },

  /**
   * Generate SHA-256 hash for a string
   */
  hashString(str) {
    return crypto.createHash("sha256").update(str).digest("hex");
  },

  /**
   * Generate MD5 hash (faster, less secure - use for file identification only)
   */
  md5(data) {
    return crypto.createHash("md5").update(data).digest("hex");
  },

  /**
   * Generate a random hash
   */
  randomHash(length = 32) {
    return crypto.randomBytes(length).toString("hex");
  },

  /**
   * Hash using CryptoJS (for browser compatibility if needed)
   */
  hashWithCryptoJS(data) {
    return CryptoJS.SHA256(data).toString();
  },

  /**
   * Compare two hashes securely (timing-safe)
   */
  compare(hash1, hash2) {
    if (hash1.length !== hash2.length) return false;

    try {
      return crypto.timingSafeEqual(Buffer.from(hash1), Buffer.from(hash2));
    } catch {
      return false;
    }
  },
};

module.exports = HashService;
