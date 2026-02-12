module.exports = {
  accessToken: {
    secret: process.env.JWT_SECRET || "fallback-secret-change-me",
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  },
  refreshToken: {
    secret:
      process.env.JWT_REFRESH_SECRET || "fallback-refresh-secret-change-me",
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "30d",
  },
};
