// Usa o SQLite nativo do Node.js v22.5+ (sem dependências externas!)
const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../../parking.db');

let db;

function getDb() {
  if (!db) {
    db = new DatabaseSync(DB_PATH);
    db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  }
  return db;
}

function initDatabase() {
  const database = getDb();

  database.exec(`
    CREATE TABLE IF NOT EXISTS vehicles (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      plate         TEXT    NOT NULL,
      model         TEXT,
      color         TEXT,
      entry_date    TEXT    NOT NULL,
      entry_time    TEXT    NOT NULL,
      exit_time     TEXT,
      total_minutes INTEGER,
      total_value   REAL,
      status        TEXT    NOT NULL DEFAULT 'open',
      created_at    TEXT    DEFAULT (datetime('now','localtime')),
      updated_at    TEXT    DEFAULT (datetime('now','localtime'))
    );

    CREATE INDEX IF NOT EXISTS idx_vehicles_plate      ON vehicles(plate);
    CREATE INDEX IF NOT EXISTS idx_vehicles_status     ON vehicles(status);
    CREATE INDEX IF NOT EXISTS idx_vehicles_entry_date ON vehicles(entry_date);
  `);

  // Migração: adiciona colunas se o banco já existia sem elas
  try { database.exec("ALTER TABLE vehicles ADD COLUMN model TEXT"); } catch (_) {}
  try { database.exec("ALTER TABLE vehicles ADD COLUMN color TEXT"); } catch (_) {}

  console.log('✅ Banco de dados inicializado (node:sqlite nativo)');
  return database;
}

module.exports = { getDb, initDatabase };
