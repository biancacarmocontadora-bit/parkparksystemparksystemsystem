const express = require('express');
const router  = express.Router();
const { getDb } = require('../database/db');

// GET /api/reports/daily?date=YYYY-MM-DD
router.get('/daily', (req, res) => {
  const date = req.query.date || new Date().toISOString().split('T')[0];
  const db   = getDb();

  const vehicles = db.prepare(
    'SELECT * FROM vehicles WHERE entry_date = ? ORDER BY entry_time ASC'
  ).all(date);

  const closed = vehicles.filter(v => v.status === 'closed');
  const open   = vehicles.filter(v => v.status === 'open');

  const totalRevenue = closed.reduce((s, v) => s + (v.total_value    || 0), 0);
  const totalMinutes = closed.reduce((s, v) => s + (v.total_minutes  || 0), 0);
  const avgMinutes   = closed.length > 0 ? Math.round(totalMinutes / closed.length) : 0;

  res.json({
    date,
    total_vehicles:  vehicles.length,
    closed_vehicles: closed.length,
    open_vehicles:   open.length,
    total_revenue:   parseFloat(totalRevenue.toFixed(2)),
    avg_minutes:     avgMinutes,
    vehicles,
  });
});

// GET /api/reports/summary
router.get('/summary', (_req, res) => {
  const db    = getDb();
  const today = new Date().toISOString().split('T')[0];

  const todayStats = db.prepare(`
    SELECT
      COUNT(*)                                                       AS total,
      COUNT(CASE WHEN status = 'open'   THEN 1 END)                 AS active,
      COUNT(CASE WHEN status = 'closed' THEN 1 END)                 AS closed,
      COALESCE(SUM(CASE WHEN status = 'closed' THEN total_value ELSE 0 END), 0) AS revenue
    FROM vehicles WHERE entry_date = ?
  `).get(today);

  const monthStats = db.prepare(`
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN status = 'closed' THEN total_value ELSE 0 END), 0) AS revenue
    FROM vehicles WHERE entry_date >= date(?, '-30 days')
  `).get(today);

  res.json({
    today: {
      total:   todayStats.total,
      active:  todayStats.active,
      closed:  todayStats.closed,
      revenue: parseFloat(todayStats.revenue.toFixed(2)),
    },
    month: {
      total:   monthStats.total,
      revenue: parseFloat(monthStats.revenue.toFixed(2)),
    },
  });
});

// GET /api/reports/dates
router.get('/dates', (_req, res) => {
  const rows = getDb().prepare(
    'SELECT DISTINCT entry_date FROM vehicles ORDER BY entry_date DESC LIMIT 90'
  ).all();
  res.json(rows.map(r => r.entry_date));
});

module.exports = router;
