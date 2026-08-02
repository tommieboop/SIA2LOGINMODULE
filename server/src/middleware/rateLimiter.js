const rateLimit = require('express-rate-limit');

const loginLimiter = rateLimit({
  windowMs: parseInt(process.env.LOGIN_RATE_LIMIT_WINDOW_MS, 10) || 900000,
  max: parseInt(process.env.LOGIN_RATE_LIMIT_MAX, 10) || 10,
  message: { message: 'Too many login attempts. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${req.ip}-${req.body.username || req.body.email || 'unknown'}`,
});

const forgotPasswordLimiter = rateLimit({
  windowMs: parseInt(process.env.FORGOT_RATE_LIMIT_WINDOW_MS, 10) || 900000,
  max: parseInt(process.env.FORGOT_RATE_LIMIT_MAX, 10) || 3,
  message: { message: 'Too many password reset requests. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${req.ip}-${req.body.email || 'unknown'}`,
});

module.exports = { loginLimiter, forgotPasswordLimiter };
