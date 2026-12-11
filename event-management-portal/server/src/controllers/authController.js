const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const { query } = require('../config/db');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config/jwt');
const emailService = require('../services/emailService');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const signToken = (user) => {
  if (!JWT_SECRET) {
    throw new ApiError(500, 'Server JWT_SECRET is not configured');
  }
  return jwt.sign(
    { id: user.id, role: user.role, email: user.email },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

const sanitizeUser = (u) => ({
  id: u.id,
  full_name: u.full_name,
  email: u.email,
  phone: u.phone,
  avatar_url: u.avatar_url || null,
  organization: u.organization,
  department: u.department,
  academic_year: u.academic_year,
  role: u.role,
  is_active: u.is_active,
  created_at: u.created_at,
});

// POST /api/auth/register (Public - ALWAYS forces role = 'student')
const register = asyncHandler(async (req, res) => {
  const { full_name, email, password, phone, organization, department, academic_year } = req.body;

  const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const { rows } = await query(
    `INSERT INTO users (full_name, email, phone, password_hash, organization, department, academic_year, role)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'student')
     RETURNING id, full_name, email, phone, avatar_url, organization, department, academic_year, role, is_active, created_at`,
    [
      full_name,
      email,
      phone || null,
      passwordHash,
      organization || null,
      department || null,
      academic_year ? parseInt(academic_year, 10) : null,
    ]
  );

  const user = rows[0];
  const token = signToken(user);

  await query(
    'INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)',
    [user.id, 'Welcome!', `Welcome to the portal, ${user.full_name}. Explore upcoming events and register with one click.`]
  );

  res.status(201).json({
    success: true,
    data: {
      user: sanitizeUser(user),
      token,
    },
  });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const { rows } = await query(
    'SELECT * FROM users WHERE email = $1',
    [email.toLowerCase().trim()]
  );

  if (rows.length === 0) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const user = rows[0];
  if (!user.is_active) {
    throw new ApiError(403, 'Your account has been deactivated. Please contact an administrator.');
  }

  if (!user.password_hash) {
    throw new ApiError(400, 'This account uses Google Sign-In. Please continue with Google.');
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = signToken(user);

  res.json({
    success: true,
    data: {
      user: sanitizeUser(user),
      token,
    },
  });
});

// POST /api/auth/google
const googleLogin = asyncHandler(async (req, res) => {
  const { credential } = req.body;
  if (!credential) {
    throw new ApiError(400, 'Google credential token is required');
  }

  if (!process.env.GOOGLE_CLIENT_ID) {
    throw new ApiError(500, 'Google OAuth is not configured on the server (missing GOOGLE_CLIENT_ID)');
  }

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    throw new ApiError(401, 'Invalid Google authentication token');
  }

  if (!payload || !payload.email) {
    throw new ApiError(400, 'Google account did not provide an email address');
  }

  const email = payload.email.toLowerCase().trim();
  const fullName = payload.name || email.split('@')[0];
  const googleId = payload.sub;
  const avatarUrl = payload.picture || null;

  const existingRes = await query('SELECT * FROM users WHERE email = $1', [email]);
  let user;

  if (existingRes.rows.length > 0) {
    user = existingRes.rows[0];
    if (!user.is_active) {
      throw new ApiError(403, 'Your account has been deactivated. Please contact an administrator.');
    }

    if (!user.google_id || !user.avatar_url) {
      const updated = await query(
        `UPDATE users
         SET google_id = COALESCE(google_id, $1),
             avatar_url = COALESCE(avatar_url, $2)
         WHERE id = $3
         RETURNING *`,
        [googleId, avatarUrl, user.id]
      );
      user = updated.rows[0];
    }
  } else {
    // New Google users always default to 'student'
    const inserted = await query(
      `INSERT INTO users (full_name, email, google_id, avatar_url, role)
       VALUES ($1, $2, $3, $4, 'student')
       RETURNING *`,
      [fullName, email, googleId, avatarUrl]
    );
    user = inserted.rows[0];

    await query(
      'INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)',
      [user.id, 'Welcome!', `Welcome to the portal, ${user.full_name}. Explore upcoming events and register with one click.`]
    );
  }

  const token = signToken(user);

  res.json({
    success: true,
    data: {
      user: sanitizeUser(user),
      token,
    },
  });
});

// POST /api/auth/logout
const logout = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: { message: 'Logged out successfully' },
  });
});

// POST /api/auth/forgot-password
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const { rows } = await query('SELECT id, full_name, email FROM users WHERE email = $1', [
    email.toLowerCase().trim(),
  ]);

  let demoResetToken = null;
  let emailSent = false;

  if (rows.length > 0) {
    const user = rows[0];
    const plainToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(plainToken).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await query(
      `INSERT INTO password_resets (user_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [user.id, tokenHash, expiresAt]
    );

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const resetUrl = `${clientUrl}/reset-password?token=${encodeURIComponent(plainToken)}`;

    if (emailService.isEmailConfigured()) {
      await emailService.sendPasswordResetEmail({
        to: user.email,
        fullName: user.full_name,
        resetUrl,
      });
      emailSent = true;
    } else {
      demoResetToken = plainToken;
    }
  }

  res.json({
    success: true,
    emailSent,
    message: emailSent
      ? 'If an account exists, a password reset email has been sent.'
      : 'If an account exists, a reset link has been generated.',
    ...(demoResetToken
      ? {
          resetToken: demoResetToken,
          note: 'SMTP not configured — showing demo reset token locally.',
        }
      : {}),
  });
});

// POST /api/auth/reset-password
const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

  const { rows } = await query(
    `SELECT * FROM password_resets
     WHERE token_hash = $1 AND used = FALSE AND expires_at > NOW()
     ORDER BY created_at DESC
     LIMIT 1`,
    [tokenHash]
  );

  if (rows.length === 0) {
    throw new ApiError(400, 'Invalid or expired reset token');
  }

  const resetRow = rows[0];
  const passwordHash = await bcrypt.hash(newPassword, 10);

  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, resetRow.user_id]);
  await query('UPDATE password_resets SET used = TRUE WHERE id = $1', [resetRow.id]);

  res.json({
    success: true,
    data: { message: 'Password has been reset successfully. You can now login.' },
  });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT id, full_name, email, phone, avatar_url, organization, department, academic_year, role, is_active, created_at
     FROM users WHERE id = $1`,
    [req.user.id]
  );

  if (rows.length === 0) {
    throw new ApiError(404, 'User not found');
  }

  res.json({
    success: true,
    data: rows[0],
  });
});

module.exports = {
  register,
  login,
  googleLogin,
  logout,
  forgotPassword,
  resetPassword,
  getMe,
};
