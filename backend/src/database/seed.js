require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { getDb, initDatabase } = require('./db');

initDatabase();
const db = getDb();

const pad = (n) => String(n).padStart(2, '0');
const dateStr = (offset = 0) => {
  const d = new Date(Date.now() - offset * 86400000);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const today     = dateStr(0);
const yesterday = dateStr(1);
const twoDays   = dateStr(2);
const threeDays = dateStr(3);

db.exec('DELETE FROM vehicles');
try { db.exec("DELETE FROM sqlite_sequence WHERE name='vehicles'"); } catch (_) {}

const insert = db.prepare(`
  INSERT INTO vehicles (plate, entry_date, entry_time, exit_time, total_minutes, total_value, status)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

const rows = [
  // Hoje - finalizados
  ['ABC1234', today, '07:30', '09:00',  90,  7.00, 'closed'],
  ['XYZ5678', today, '08:00', '10:15', 135,  8.50, 'closed'],
  ['DEF9012', today, '08:30', '12:15', 225, 11.50, 'closed'],
  ['GHI3456', today, '09:00', '10:00',  60,  6.00, 'closed'],
  ['JKL7890', today, '09:30', '11:30', 120,  8.00, 'closed'],
  ['RST2468', today, '10:00', '10:35',  35,  6.00, 'closed'],
  // Hoje - ativos
  ['MNO1234', today, '11:00', null, null, null, 'open'],
  ['PQR5678', today, '12:30', null, null, null, 'open'],
  ['STU9012', today, '13:45', null, null, null, 'open'],
  // Ontem
  ['VWX3456', yesterday, '08:00', '10:30', 150,  9.00, 'closed'],
  ['YZA7890', yesterday, '09:00', '09:45',  45,  6.00, 'closed'],
  ['BCD1234', yesterday, '10:00', '14:00', 240, 12.00, 'closed'],
  ['EFG5678', yesterday, '14:00', '15:30',  90,  7.00, 'closed'],
  ['HIJ9012', yesterday, '16:00', '17:00',  60,  6.00, 'closed'],
  // 2 dias atrás
  ['KLM3456', twoDays, '07:00', '09:00', 120,  8.00, 'closed'],
  ['NOP7890', twoDays, '10:00', '11:00',  60,  6.00, 'closed'],
  ['QRS1234', twoDays, '13:00', '17:45', 285, 13.50, 'closed'],
  ['TUV5678', twoDays, '08:30', '09:20',  50,  6.00, 'closed'],
  // 3 dias atrás
  ['WXY9012', threeDays, '09:00', '11:15', 135,  8.50, 'closed'],
  ['ZAB3456', threeDays, '14:00', '16:00', 120,  8.00, 'closed'],
];

// Usar transação SQL manual (node:sqlite não tem .transaction())
db.exec('BEGIN TRANSACTION');
try {
  for (const r of rows) insert.run(...r);
  db.exec('COMMIT');
} catch (err) {
  db.exec('ROLLBACK');
  throw err;
}

console.log(`✅ ${rows.length} registros inseridos com sucesso!`);
console.log(`📅 Hoje: ${today}  |  Ontem: ${yesterday}  |  2 dias: ${twoDays}`);
