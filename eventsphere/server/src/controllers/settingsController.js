const { query } = require('../config/db');

exports.getSettings = async (req, res, next) => {
  try {
    const { rows } = await query('SELECT key, value FROM settings');
    const obj = {};
    for (const r of rows) obj[r.key] = r.value;
    res.json({ success: true, data: obj });
  } catch (err) {
    next(err);
  }
};

exports.updateSettings = async (req, res, next) => {
  try {
    const { app_name, tax_percent } = req.body;
    if (app_name !== undefined) {
      await query(
        `INSERT INTO settings (key, value) VALUES ('app_name', $1)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [String(app_name).trim()]
      );
    }
    if (tax_percent !== undefined) {
      await query(
        `INSERT INTO settings (key, value) VALUES ('tax_percent', $1)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [String(Number(tax_percent))]
      );
    }
    const { rows } = await query('SELECT key, value FROM settings');
    const obj = {};
    for (const r of rows) obj[r.key] = r.value;
    res.json({ success: true, data: obj });
  } catch (err) {
    next(err);
  }
};
