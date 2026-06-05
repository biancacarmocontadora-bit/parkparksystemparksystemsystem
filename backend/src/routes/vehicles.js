const express = require('express');
const router  = express.Router();
const { getDb } = require('../database/db');

// ─── Helpers ────────────────────────────────────────────────────────────────

function normalizePlate(raw) {
  return String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function calcMinutes(entryDate, entryTime, exitDate, exitTime) {
  const entry = new Date(`${entryDate}T${entryTime}:00`);
  const exit  = new Date(`${exitDate || entryDate}T${exitTime}:00`);
  return Math.round((exit - entry) / 60000);
}

function calculatePrice(totalMinutes) {
  if (totalMinutes <= 0)  return 0;
  if (totalMinutes <= 60) return 6.00;
  const excess = totalMinutes - 60;
  return parseFloat((6 + (excess / 60) * 2).toFixed(2));
}

// ─── Routes ─────────────────────────────────────────────────────────────────

// POST /api/vehicles/entry
router.post('/entry', (req, res) => {
  const { plate, entry_date, entry_time, model, color } = req.body;
  if (!plate || !entry_date || !entry_time) {
    return res.status(400).json({ error: 'Placa, data e hora de entrada são obrigatórios.' });
  }

  const db = getDb();
  const normalizedPlate = normalizePlate(plate);

  const existing = db.prepare(
    "SELECT id FROM vehicles WHERE plate = ? AND status = 'open'"
  ).get(normalizedPlate);

  if (existing) {
    return res.status(409).json({
      error: `Veículo ${plate} já está estacionado (ID ${existing.id}).`
    });
  }

  const result = db.prepare(`
    INSERT INTO vehicles (plate, model, color, entry_date, entry_time, status)
    VALUES (?, ?, ?, ?, ?, 'open')
  `).run(normalizedPlate, model || null, color || null, entry_date, entry_time);

  const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ success: true, vehicle });
});

// POST /api/vehicles/exit/:id
router.post('/exit/:id', (req, res) => {
  const { id }  = req.params;
  const { exit_time, exit_date } = req.body;

  if (!exit_time) {
    return res.status(400).json({ error: 'Hora de saída é obrigatória.' });
  }

  const db      = getDb();
  const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(id);

  if (!vehicle)                    return res.status(404).json({ error: 'Veículo não encontrado.' });
  if (vehicle.status === 'closed') return res.status(400).json({ error: 'Veículo já finalizado.' });

  const exitDate    = exit_date || vehicle.entry_date;
  const totalMinutes = calcMinutes(vehicle.entry_date, vehicle.entry_time, exitDate, exit_time);

  if (totalMinutes < 0) {
    return res.status(400).json({ error: 'Hora de saída anterior à entrada.' });
  }

  const totalValue = calculatePrice(totalMinutes);

  db.prepare(`
    UPDATE vehicles
    SET exit_time = ?, total_minutes = ?, total_value = ?,
        status = 'closed', updated_at = (datetime('now','localtime'))
    WHERE id = ?
  `).run(exit_time, totalMinutes, totalValue, id);

  const updated = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(id);
  res.json({ success: true, vehicle: updated });
});

// GET /api/vehicles/active
router.get('/active', (_req, res) => {
  const vehicles = getDb().prepare(
    "SELECT * FROM vehicles WHERE status = 'open' ORDER BY entry_date ASC, entry_time ASC"
  ).all();
  res.json(vehicles);
});

// GET /api/vehicles/today
router.get('/today', (_req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const vehicles = getDb().prepare(
    'SELECT * FROM vehicles WHERE entry_date = ? ORDER BY entry_time DESC'
  ).all(today);
  res.json(vehicles);
});

// GET /api/vehicles/history
router.get('/history', (req, res) => {
  const { page = 1, limit = 50, plate, startDate, endDate, status } = req.query;
  const offset = (Number(page) - 1) * Number(limit);
  const db = getDb();

  let where  = 'WHERE 1=1';
  const args = [];

  if (plate)     { where += ' AND plate LIKE ?';       args.push(`%${normalizePlate(plate)}%`); }
  if (startDate) { where += ' AND entry_date >= ?';    args.push(startDate); }
  if (endDate)   { where += ' AND entry_date <= ?';    args.push(endDate); }
  if (status)    { where += ' AND status = ?';         args.push(status); }

  const { count } = db.prepare(`SELECT COUNT(*) AS count FROM vehicles ${where}`).get(...args);
  const vehicles  = db.prepare(
    `SELECT * FROM vehicles ${where} ORDER BY entry_date DESC, entry_time DESC LIMIT ? OFFSET ?`
  ).all(...args, Number(limit), offset);

  res.json({ vehicles, total: count, page: Number(page), limit: Number(limit) });
});

// GET /api/vehicles/search?plate=
router.get('/search', (req, res) => {
  const { plate } = req.query;
  if (!plate) return res.status(400).json({ error: 'Informe a placa.' });
  const vehicles = getDb().prepare(
    'SELECT * FROM vehicles WHERE plate LIKE ? ORDER BY entry_date DESC, entry_time DESC LIMIT 20'
  ).all(`%${normalizePlate(plate)}%`);
  res.json(vehicles);
});

// GET /api/vehicles/:id
router.get('/:id', (req, res) => {
  const vehicle = getDb().prepare('SELECT * FROM vehicles WHERE id = ?').get(req.params.id);
  if (!vehicle) return res.status(404).json({ error: 'Veículo não encontrado.' });
  res.json(vehicle);
});

// DELETE /api/vehicles/:id
router.delete('/:id', (req, res) => {
  const db = getDb();
  const v  = db.prepare('SELECT id FROM vehicles WHERE id = ?').get(req.params.id);
  if (!v) return res.status(404).json({ error: 'Veículo não encontrado.' });
  db.prepare('DELETE FROM vehicles WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
