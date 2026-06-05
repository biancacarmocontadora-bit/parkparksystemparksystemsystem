const express = require('express');
const router  = express.Router();
const { getDb } = require('../database/db');
const { printEntryTicket, printExitReceipt } = require('../utils/rawPrint');

// POST /api/print/ticket  { vehicle_id }
router.post('/ticket', (req, res) => {
  const { vehicle_id } = req.body;
  if (!vehicle_id) return res.status(400).json({ error: 'vehicle_id obrigatorio.' });

  const vehicle = getDb().prepare('SELECT * FROM vehicles WHERE id = ?').get(vehicle_id);
  if (!vehicle) return res.status(404).json({ error: 'Veiculo nao encontrado.' });

  try {
    const result = printEntryTicket(vehicle);
    res.json({ success: true, result });
  } catch (err) {
    console.error('[print/ticket]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/print/receipt  { vehicle_id, cpf? }
router.post('/receipt', (req, res) => {
  const { vehicle_id, cpf } = req.body;
  if (!vehicle_id) return res.status(400).json({ error: 'vehicle_id obrigatorio.' });

  const vehicle = getDb().prepare('SELECT * FROM vehicles WHERE id = ?').get(vehicle_id);
  if (!vehicle) return res.status(404).json({ error: 'Veiculo nao encontrado.' });

  try {
    const result = printExitReceipt(vehicle, cpf || '');
    res.json({ success: true, result });
  } catch (err) {
    console.error('[print/receipt]', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
