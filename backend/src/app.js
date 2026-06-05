require('dotenv').config();
const express  = require('express');
const cors     = require('cors');
const morgan   = require('morgan');

const { initDatabase } = require('./database/db');
const vehiclesRouter   = require('./routes/vehicles');
const reportsRouter    = require('./routes/reports');
const printRouter      = require('./routes/print');

const app  = express();
const PORT = process.env.PORT || 3001;

// ─── Boot ────────────────────────────────────────────────────────────────────
initDatabase();

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({
  origin: true,        // ← aceita qualquer origem (rede local e futuro deploy)
  credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json());

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/vehicles', vehiclesRouter);
app.use('/api/reports',  reportsRouter);
app.use('/api/print',    printRouter);

app.get('/api/health', (_req, res) =>
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
);

// ─── Error handler ────────────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Erro interno do servidor.' });
});

// ─── Start ───────────────────────────────────────────────────────────────────
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚗  ParkingAPI rodando em http://localhost:${PORT}`);
  console.log(`📋  Endpoints disponíveis:`);
  console.log(`    GET  /api/health`);
  console.log(`    POST /api/vehicles/entry`);
  console.log(`    POST /api/vehicles/exit/:id`);
  console.log(`    GET  /api/vehicles/active`);
  console.log(`    GET  /api/vehicles/today`);
  console.log(`    GET  /api/vehicles/history`);
  console.log(`    GET  /api/vehicles/search?plate=`);
  console.log(`    GET  /api/reports/daily?date=`);
  console.log(`    GET  /api/reports/summary`);
  console.log(`    GET  /api/reports/dates\n`);
});

module.exports = app;
