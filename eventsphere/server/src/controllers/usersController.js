const { query } = require('../config/db');
const { ApiError } = require('../middleware/errorHandler');
const { getPagination } = require('../utils/helpers');

exports.getPersonas = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT id, name, email, role, department, year_of_study, organization, phone, avatar_url
       FROM users
       WHERE is_active = TRUE
       ORDER BY
         CASE role WHEN 'admin' THEN 1 WHEN 'organizer' THEN 2 ELSE 3 END,
         name ASC`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.listUsers = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const { role, search } = req.query;
    const params = [];
    const conditions = [];

    if (role) {
      params.push(role);
      conditions.push(`role = $${params.length}`);
    }
    if (search) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(name ILIKE $${params.length} OR email ILIKE $${params.length})`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countRes = await query(`SELECT COUNT(*)::INT AS total FROM users ${whereClause}`, params);
    const total = countRes.rows[0].total;

    params.push(limit, offset);
    const { rows } = await query(
      `SELECT id, name, email, role, department, year_of_study, organization, phone, avatar_url, is_active, created_at
       FROM users ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({
      success: true,
      data: rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

exports.getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (req.currentUser.role !== 'admin' && req.currentUser.id !== id) {
      throw new ApiError(403, 'You can only view your own profile');
    }
    const { rows } = await query(
      'SELECT id, name, email, role, department, year_of_study, organization, phone, avatar_url, is_active, created_at FROM users WHERE id = $1',
      [id]
    );
    if (!rows.length) throw new ApiError(404, 'User not found');
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.createUser = async (req, res, next) => {
  try {
    const { name, email, role = 'student', department, year_of_study, organization, phone } = req.body;
    const { rows } = await query(
      `INSERT INTO users (name, email, role, department, year_of_study, organization, phone)
       VALUES ($1, LOWER(TRIM($2)), $3, $4, $5, COALESCE($6, 'Acropolis Institute of Technology & Research'), $7)
       RETURNING id, name, email, role, department, year_of_study, organization, phone, avatar_url, is_active, created_at`,
      [name.trim(), email, role, department || null, year_of_study || null, organization || null, phone || null]
    );
    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (req.currentUser.role !== 'admin' && req.currentUser.id !== id) {
      throw new ApiError(403, 'You can only update your own profile');
    }

    const { name, email, department, year_of_study, organization, phone, is_active } = req.body;
    const isAdmin = req.currentUser.role === 'admin';

    const { rows } = await query(
      `UPDATE users
       SET name = COALESCE($1, name),
           email = COALESCE(LOWER(TRIM($2)), email),
           department = COALESCE($3, department),
           year_of_study = COALESCE($4, year_of_study),
           organization = COALESCE($5, organization),
           phone = COALESCE($6, phone),
           is_active = CASE WHEN $7::BOOLEAN IS NOT NULL AND $8::BOOLEAN THEN $7::BOOLEAN ELSE is_active END
       WHERE id = $9
       RETURNING id, name, email, role, department, year_of_study, organization, phone, avatar_url, is_active, created_at`,
      [name || null, email || null, department || null, year_of_study || null, organization || null, phone || null, is_active ?? null, isAdmin, id]
    );

    if (!rows.length) throw new ApiError(404, 'User not found');
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.updateUserRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    const { rows } = await query(
      `UPDATE users SET role = $1 WHERE id = $2
       RETURNING id, name, email, role, department, year_of_study, organization, phone, is_active`,
      [role, id]
    );
    if (!rows.length) throw new ApiError(404, 'User not found');
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (req.currentUser.id === id) {
      throw new ApiError(400, 'Cannot delete the currently active person');
    }
    const { rows } = await query('DELETE FROM users WHERE id = $1 RETURNING id', [id]);
    if (!rows.length) throw new ApiError(404, 'User not found');
    res.json({ success: true, data: { id } });
  } catch (err) {
    next(err);
  }
};
