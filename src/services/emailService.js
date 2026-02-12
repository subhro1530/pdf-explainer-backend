const nodemailer = require("nodemailer");

// Create transporter
let transporter = null;

const initTransporter = () => {
  if (transporter) return transporter;

  // Check if email is configured
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
    console.log(
      "Email service not configured - emails will be logged to console",
    );
    return null;
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_PORT === "465",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return transporter;
};

/**
 * Email Service
 */
const EmailService = {
  /**
   * Send email
   */
  async send({ to, subject, html, text }) {
    const transport = initTransporter();

    const mailOptions = {
      from: process.env.EMAIL_FROM || "noreply@pdfexplainer.com",
      to,
      subject,
      html,
      text,
    };

    if (!transport) {
      // Log email to console in development
      console.log("📧 Email (not sent - no transport configured):");
      console.log(`  To: ${to}`);
      console.log(`  Subject: ${subject}`);
      console.log(`  Content: ${text || html}`);
      return { messageId: "mock-" + Date.now() };
    }

    try {
      const result = await transport.sendMail(mailOptions);
      return result;
    } catch (error) {
      console.error("Email send error:", error.message);
      throw error;
    }
  },

  /**
   * Send verification email
   */
  async sendVerificationEmail(to, token) {
    const verifyUrl = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;

    return this.send({
      to,
      subject: "Verify your PDF Explainer account",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #333;">Welcome to PDF Explainer!</h1>
          <p>Thank you for signing up. Please verify your email address by clicking the button below:</p>
          <a href="${verifyUrl}" style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0;">
            Verify Email
          </a>
          <p style="color: #666; font-size: 14px;">Or copy and paste this link: ${verifyUrl}</p>
          <p style="color: #666; font-size: 14px;">This link expires in 24 hours.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #999; font-size: 12px;">If you didn't create an account, please ignore this email.</p>
        </div>
      `,
      text: `Welcome to PDF Explainer! Verify your email by visiting: ${verifyUrl}`,
    });
  },

  /**
   * Send password reset email
   */
  async sendPasswordResetEmail(to, token) {
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;

    return this.send({
      to,
      subject: "Reset your PDF Explainer password",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #333;">Password Reset Request</h1>
          <p>We received a request to reset your password. Click the button below to set a new password:</p>
          <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0;">
            Reset Password
          </a>
          <p style="color: #666; font-size: 14px;">Or copy and paste this link: ${resetUrl}</p>
          <p style="color: #666; font-size: 14px;">This link expires in 1 hour.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #999; font-size: 12px;">If you didn't request a password reset, please ignore this email and your password will remain unchanged.</p>
        </div>
      `,
      text: `Reset your password by visiting: ${resetUrl}. This link expires in 1 hour.`,
    });
  },

  /**
   * Send welcome email
   */
  async sendWelcomeEmail(to, name) {
    return this.send({
      to,
      subject: "Welcome to PDF Explainer!",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #333;">Welcome to PDF Explainer, ${name || "there"}!</h1>
          <p>Thank you for joining us. Here's what you can do with PDF Explainer:</p>
          <ul>
            <li>Upload PDFs and get AI-powered explanations</li>
            <li>Bookmark important explanations for later</li>
            <li>Choose different difficulty levels</li>
            <li>Export your bookmarks</li>
          </ul>
          <a href="${process.env.FRONTEND_URL}" style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0;">
            Get Started
          </a>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #666; font-size: 14px;">Need help? Contact our support team anytime.</p>
        </div>
      `,
      text: `Welcome to PDF Explainer, ${name || "there"}! Visit ${process.env.FRONTEND_URL} to get started.`,
    });
  },

  /**
   * Send subscription upgrade confirmation
   */
  async sendSubscriptionEmail(to, planName) {
    return this.send({
      to,
      subject: `Your PDF Explainer subscription has been updated`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #333;">Subscription Updated</h1>
          <p>Your subscription has been updated to the <strong>${planName}</strong> plan.</p>
          <p>You now have access to all the features included in your plan. Enjoy!</p>
          <a href="${process.env.FRONTEND_URL}/dashboard" style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0;">
            View Dashboard
          </a>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #666; font-size: 14px;">Questions about your subscription? Contact us anytime.</p>
        </div>
      `,
      text: `Your subscription has been updated to the ${planName} plan.`,
    });
  },
};

module.exports = EmailService;
