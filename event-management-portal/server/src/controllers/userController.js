const bcrypt = require('bcryptjs');
const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/users (admin only)
const getUsers = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const offset = (page - 1) * limit;
  const search = (req.query.search || '').trim();
  const role = (req.query.role || '').trim();

  const conditions = [];
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(full_name ILIKE $${params.length} OR email ILIKE $${params.length})`);
  }

  if (role && ['admin', 'organizer', 'student'].includes(role)) {
    params.push(role);
    conditions.push(`role = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRes = await query(`SELECT COUNT(*)::INT AS total FROM users ${whereClause}`, params);
  const total = countRes.rows[0].total;

  params.push(limit, offset);
  const { rows } = await query(
    `SELECT id, full_name, email, phone, organization, department, academic_year, role, is_active, created_at
     FROM users
     ${whereClause}
     ORDER BY created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  res.json({
    success: true,
    data: rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

// GET /api/users/:id (admin or self)
const getUserById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (req.user.role !== 'admin' && req.user.id !== id) {
    throw new ApiError(403, 'You do not have permission to view this user');
  }

  const { rows } = await query(
    `SELECT id, full_name, email, phone, organization, department, academic_year, role, is_active, created_at
     FROM users WHERE id = $1`,
    [id]
  );

  if (rows.length === 0) {
    throw new ApiError(404, 'User not found');
  }

  res.json({ success: true, data: rows[0] });
});

// POST /api/users (admin only — can set role)
const createUser = asyncHandler(async (req, res) => {
  const {
    full_name,
    email,
    password,
    phone,
    organization,
    department,
    academic_year,
    role = 'student',
  } = req.body;

  if (!['admin', 'organizer', 'student'].includes(role)) {
    throw new ApiError(400, 'Invalid role');
  }

  const existing = await query('SELECT id FROM users WHERE email = $1', [email.toLowerCase().trim()]);
  if (existing.rows.length > 0) {
    throw new ApiError(409, 'Email is already registered');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const { rows } = await query(
    `INSERT INTO users (full_name, email, phone, password_hash, organization, department, academic_year, role)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id, full_name, email, phone, organization, department, academic_year, role, is_active, created_at`,
    [
      full_name,
      email.toLowerCase().trim(),
      phone || null,
      passwordHash,
      organization || null,
      department || null,
      academic_year ? parseInt(academic_year, 10) : null,
      role,
    ]
  );

  res.status(201).json({ success: true, data: rows[0] });
});

// PUT /api/users/:id (admin or self; self cannot change own role or email; supports password change)
const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (req.user.role !== 'admin' && req.user.id !== id) {
    throw new ApiError(403, 'You do not have permission to update this user');
  }

  const existingRes = await query('SELECT * FROM users WHERE id = $1', [id]);
  if (existingRes.rows.length === 0) {
    throw new ApiError(404, 'User not found');
  }
  const existingUser = existingRes.rows[0];

  const {
    full_name,
    phone,
    organization,
    department,
    academic_year,
    role,
    current_password,
    new_password,
  } = req.body;

  // Password change flow (when user supplies current_password + new_password)
  let nextPasswordHash = existingUser.password_hash;
  if (new_password) {
    if (req.user.id === id) {
      if (!current_password) {
        throw new ApiError(400, 'Current password is required to set a new password');
      }
      const match = await bcrypt.compare(current_password, existingUser.password_hash);
      if (!match) {
        throw new ApiError(400, 'Current password is incorrect');
      }
    }
    if (new_password.length < 8) {
      throw new ApiError(400, 'New password must be at least 8 characters');
    }
    nextPasswordHash = await bcrypt.hash(new_password, 10);
  }

  // Self cannot change own role
  let nextRole = existingUser.role;
  if (role && req.user.role === 'admin' && req.user.id !== id) {
    if (!['admin', 'organizer', 'student'].includes(role)) {
      throw new ApiError(400, 'Invalid role');
    }
    nextRole = role;
  }

  const { rows } = await query(
    `UPDATE users
     SET full_name = COALESCE($1, full_name),
         phone = $2,
         organization = $3,
         department = $4,
         academic_year = $5,
         role = $6,
         password_hash = $7
     WHERE id = $8
     RETURNING id, full_name, email, phone, organization, department, academic_year, role, is_active, created_at`,
    [
      full_name || existingUser.full_name,
      phone !== undefined ? phone || null : existingUser.phone,
      organization !== undefined ? organization || null : existingUser.organization,
      department !== undefined ? department || null : existingUser.department,
      academic_year !== undefined ? (academic_year ? parseInt(academic_year, 10) : null) : existingUser.academic_year,
      nextRole,
      nextPasswordHash,
      id,
    ]
  );

  res.json({ success: true, data: rows[0] });
});

// DELETE /api/users/:id (admin only; cannot delete self; cannot delete last admin)
const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (req.user.id === id) {
    throw new ApiError(400, 'You cannot delete your own account');
  }

  const userRes = await query('SELECT id, role FROM users WHERE id = $1', [id]);
  if (userRes.rows.length === 0) {
    throw new ApiError(404, 'User not found');
  }

  if (userRes.rows[0].role === 'admin') {
    const adminCountRes = await query("SELECT COUNT(*)::INT AS cnt FROM users WHERE role = 'admin'");
    if (adminCountRes.rows[0].cnt <= 1) {
      throw new ApiError(400, 'Cannot delete the last remaining admin account');
    }
  }

  await query('DELETE FROM users WHERE id = $1', [id]);

  res.json({ success: true, data: { message: 'User deleted successfully' } });
});

// PUT /api/users/:id/toggle-active (admin only)
const toggleActiveUser = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (req.user.id === id) {
    throw new ApiError(400, 'You cannot deactivate your own account');
  }

  const { rows } = await query(
    `UPDATE users SET is_active = NOT is_active
     WHERE id = $1
     RETURNING id, full_name, email, role, is_active`,
    [id]
  );

  if (rows.length === 0) {
    throw new ApiError(404, 'User not found');
  }

  res.json({ success: true, data: rows[0] });
});

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  toggleActiveUser,
};
