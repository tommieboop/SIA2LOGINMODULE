const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { Op } = require('sequelize');
const speakeasy = require('speakeasy');
const { v4: uuidv4 } = require('uuid');

const User = require('../models/User');
const Session = require('../models/Session');
const { authenticate } = require('../middleware/auth');
const { loginLimiter, forgotPasswordLimiter } = require('../middleware/rateLimiter');
const { sendPasswordChangeEmail } = require('../utils/mailer');

const router = express.Router();

function generateToken(userId, rememberMe = false) {
  const expiresIn = rememberMe
    ? (process.env.JWT_REMEMBER_EXPIRES_IN || '7d')
    : (process.env.JWT_EXPIRES_IN || '15m');
  const token = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn });
  return { token, expiresIn };
}

function computeExpiry(expiresIn) {
  const units = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  const match = expiresIn.match(/^(\d+)([smhd])$/);
  if (!match) return new Date(Date.now() + 15 * 60000);
  return new Date(Date.now() + parseInt(match[1], 10) * (units[match[2]] || 60000));
}

async function verifyRecaptcha(response) {
  if (!response) return false;

  const secretKey = process.env.RECAPTCHA_SECRET_KEY || '6LeIxAcTAAAAAGG-vFI1TnRWxMZNFuojJ4WifJWe';
  const verifyRes = await fetch('https://www.google.com/recaptcha/api/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ secret: secretKey, response }).toString(),
  });

  const data = await verifyRes.json();
  return Boolean(data.success);
}

async function storeSession(userId, token, expiresAt) {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  await Session.create({
    user_id: userId,
    token_hash: tokenHash,
    expires_at: expiresAt,
  });
}

// ─── POST /api/auth/login ───
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { username, password, rememberMe, mfaCode, recaptchaToken } = req.body;

    const captchaVerified = await verifyRecaptcha(recaptchaToken);
    if (!captchaVerified) {
      return res.status(400).json({ message: 'reCAPTCHA verification failed.' });
    }

    if (!username || !password) {
      return res.status(400).json({ message: 'Invalid username or password.' });
    }

    const user = await User.findOne({
      where: {
        [Op.or]: [
          { username },
          { email: username },
        ],
      },
    });

    if (!user) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    // ── Check lockout ──
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      return res.status(423).json({ message: 'Invalid username or password.' });
    }

    // ── Verify password ──
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      await user.increment('failed_attempts');
      const updatedUser = await User.findByPk(user.id);
      const maxAttempts = parseInt(process.env.MAX_FAILED_ATTEMPTS, 10) || 5;
      if (updatedUser.failed_attempts >= maxAttempts) {
        const lockMinutes = parseInt(process.env.LOCKOUT_DURATION_MINUTES, 10) || 15;
        updatedUser.locked_until = new Date(Date.now() + lockMinutes * 60000);
        await updatedUser.save();
      }
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    // ── Handle MFA ──
    if (user.mfa_secret && !mfaCode) {
      return res.json({ mfaRequired: true, userId: user.id });
    }

    if (user.mfa_secret && mfaCode) {
      const verified = speakeasy.totp.verify({
        secret: user.mfa_secret,
        encoding: 'base32',
        token: mfaCode,
        window: 1,
      });
      if (!verified) {
        return res.status(401).json({ message: 'Invalid username or password.' });
      }
    }

    // ── Success: reset lockout, create session ──
    user.failed_attempts = 0;
    user.locked_until = null;
    await user.save();

    const { token, expiresIn } = generateToken(user.id, !!rememberMe);
    const expiresAt = computeExpiry(expiresIn);
    await storeSession(user.id, token, expiresAt);

    res.json({
      token,
      expiresAt: expiresAt.toISOString(),
      user: { id: user.id, username: user.username, email: user.email, role: user.role, full_name: user.full_name, student_id: user.student_id, year: user.year, course: user.course, section: user.section, employee_id: user.employee_id, role_position: user.role_position, department: user.department },
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ─── POST /api/auth/logout ───
router.post('/logout', authenticate, async (req, res) => {
  try {
    const tokenHash = crypto.createHash('sha256').update(req.token).digest('hex');
    await Session.destroy({ where: { token_hash: tokenHash, user_id: req.userId } });
    res.json({ message: 'Logged out successfully.' });
  } catch (err) {
    console.error('Logout error:', err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ─── GET /api/auth/me ───
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await User.findByPk(req.userId, {
      attributes: ['id', 'username', 'email', 'role', 'full_name', 'student_id', 'year', 'course', 'section', 'employee_id', 'role_position', 'department', 'created_at'],
    });
    if (!user) {
      return res.status(401).json({ message: 'User not found.' });
    }
    res.json({ user });
  } catch (err) {
    console.error('Me error:', err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ─── POST /api/auth/register ───
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, recaptchaToken, role, full_name, student_id, year, course, section, employee_id, role_position, department } = req.body;

    const captchaVerified = await verifyRecaptcha(recaptchaToken);
    if (!captchaVerified) {
      return res.status(400).json({ message: 'reCAPTCHA verification failed.' });
    }

    if (!username || !email || !password) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    if (username.length < 3) {
      return res.status(400).json({ message: 'Username must be at least 3 characters.' });
    }

    const passwordErrors = [];
    if (password.length < 8) passwordErrors.push('at least 8 characters');
    if (!/[A-Z]/.test(password)) passwordErrors.push('an uppercase letter');
    if (!/[a-z]/.test(password)) passwordErrors.push('a lowercase letter');
    if (!/[0-9]/.test(password)) passwordErrors.push('a number');
    if (!/[!@#$%^&*()_+\-={}\[\]|:;"'<>,.?/~`]/.test(password)) passwordErrors.push('a special character');

    if (passwordErrors.length > 0) {
      return res.status(400).json({
        message: `Password must contain ${passwordErrors.join(', ')}.`,
      });
    }

    if (password.toLowerCase().includes(username.toLowerCase())) {
      return res.status(400).json({
        message: 'Password cannot contain your username.',
      });
    }

    const existingUser = await User.findOne({
      where: { [Op.or]: [{ username }, { email }] },
    });
    if (existingUser) {
      if (existingUser.username === username) {
        return res.status(409).json({ message: 'Username is already taken.' });
      }
      return res.status(409).json({ message: 'Email is already registered.' });
    }

    const hashedPassword = await bcrypt.hash(password, parseInt(process.env.BCRYPT_ROUNDS, 10) || 12);

    const user = await User.create({
      username,
      email,
      password: hashedPassword,
      role: role || 'student',
      full_name: full_name || username,
      student_id: student_id || null,
      year: year || null,
      course: course || null,
      section: section || null,
      employee_id: employee_id || null,
      role_position: role_position || null,
      department: department || null,
    });

    res.status(201).json({
      message: 'Account created successfully. You can now log in.',
      user: { id: user.id, username: user.username, email: user.email, role: user.role, full_name: user.full_name },
    });
  } catch (err) {
    console.error('Register error:', err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ─── POST /api/auth/change-password ───
router.post('/change-password', forgotPasswordLimiter, async (req, res) => {
  try {
    const { email, recaptchaToken } = req.body;

    const captchaVerified = await verifyRecaptcha(recaptchaToken);
    if (!captchaVerified) {
      return res.status(400).json({ message: 'reCAPTCHA verification failed.' });
    }

    if (!email) {
      return res.status(400).json({ message: 'Email is required.' });
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.json({ message: 'If that email exists, a password change email has been sent.' });
    }

    const changeToken = uuidv4() + crypto.randomBytes(16).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(changeToken).digest('hex');

    user.reset_token_hash = tokenHash;
    user.reset_token_expires = new Date(Date.now() + 3600000);
    await user.save();

    const changeLink = `${process.env.CLIENT_URL || 'http://localhost:5173'}/set-new-password?token=${changeToken}&email=${encodeURIComponent(email)}`;

    try {
      await sendPasswordChangeEmail(email, changeLink);
    } catch (mailErr) {
      console.error('Mail error:', mailErr);
      return res.status(500).json({ message: 'Unable to send password change email right now. Please check the server SMTP configuration and try again.' });
    }

    res.json({ message: `If that email exists, a password change email has been sent to ${email}.` });
  } catch (err) {
    console.error('Change password error:', err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ─── POST /api/auth/set-new-password ───
router.post('/set-new-password', async (req, res) => {
  try {
    const { token, email, password } = req.body;

    if (!token || !email || !password) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    const passwordErrors = [];
    if (password.length < 8) passwordErrors.push('at least 8 characters');
    if (!/[A-Z]/.test(password)) passwordErrors.push('an uppercase letter');
    if (!/[a-z]/.test(password)) passwordErrors.push('a lowercase letter');
    if (!/[0-9]/.test(password)) passwordErrors.push('a number');
    if (!/[!@#$%^&*()_+\-={}\[\]|:;"'<>,.?/~`]/.test(password)) passwordErrors.push('a special character');

    if (passwordErrors.length > 0) {
      return res.status(400).json({
        message: `Password must contain ${passwordErrors.join(', ')}.`,
      });
    }

    const user = await User.findOne({ where: { email } });
    if (!user || !user.reset_token_hash || !user.reset_token_expires) {
      return res.status(400).json({ message: 'Invalid or expired password change token.' });
    }

    if (new Date(user.reset_token_expires) < new Date()) {
      return res.status(400).json({ message: 'Invalid or expired password change token.' });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    if (tokenHash !== user.reset_token_hash) {
      return res.status(400).json({ message: 'Invalid or expired password change token.' });
    }

    if (password.toLowerCase().includes(user.username.toLowerCase())) {
      return res.status(400).json({
        message: 'Password cannot contain your username.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, parseInt(process.env.BCRYPT_ROUNDS, 10) || 12);

    user.password = hashedPassword;
    user.reset_token_hash = null;
    user.reset_token_expires = null;
    user.failed_attempts = 0;
    user.locked_until = null;
    await user.save();

    await Session.destroy({ where: { user_id: user.id } });

    res.json({ message: 'Your password has been changed successfully. You can now log in.' });
  } catch (err) {
    console.error('Set new password error:', err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ─── POST /api/auth/mfa/setup ───
router.post('/mfa/setup', authenticate, async (req, res) => {
  try {
    const secret = speakeasy.generateSecret({ name: `SIA2-Login (${req.userId})` });
    const user = await User.findByPk(req.userId);
    user.mfa_secret = secret.base32;
    await user.save();

    res.json({
      secret: secret.base32,
      otpauth_url: secret.otpauth_url,
    });
  } catch (err) {
    console.error('MFA setup error:', err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
