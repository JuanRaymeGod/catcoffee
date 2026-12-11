import Database from 'better-sqlite3';
export const db = new Database(process.env.DB_FILE || './catcoffee.db');
db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');
db.exec(`
CREATE TABLE IF NOT EXISTS supplies(
  id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE,
  unit TEXT NOT NULL CHECK(unit IN ('g','ml','und')),
  stock REAL NOT NULL DEFAULT 0 CHECK(stock >= 0),
  min_stock REAL NOT NULL DEFAULT 0 CHECK(min_stock >= 0));
CREATE TABLE IF NOT EXISTS products(
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL,
  price REAL NOT NULL CHECK(price >= 0),            -- precio de lista, IGV incluido
  stock REAL CHECK(stock IS NULL OR stock >= 0),    -- solo para productos SIN receta
  active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS recipes(
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  supply_id INTEGER NOT NULL REFERENCES supplies(id) ON DELETE RESTRICT,
  qty REAL NOT NULL CHECK(qty > 0), PRIMARY KEY(product_id, supply_id));
CREATE TABLE IF NOT EXISTS sales(
  id INTEGER PRIMARY KEY, ticket TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  payment_method TEXT NOT NULL CHECK(payment_method IN ('efectivo','tarjeta','yape','plin')),
  subtotal REAL NOT NULL, igv REAL NOT NULL, total REAL NOT NULL);
CREATE TABLE IF NOT EXISTS sale_items(
  id INTEGER PRIMARY KEY, sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id), name TEXT NOT NULL,
  qty INTEGER NOT NULL CHECK(qty > 0), unit_price REAL NOT NULL, note TEXT);
CREATE TABLE IF NOT EXISTS inventory_movements(
  id INTEGER PRIMARY KEY, created_at TEXT NOT NULL DEFAULT (datetime('now')),
  supply_id INTEGER REFERENCES supplies(id), product_id INTEGER REFERENCES products(id),
  type TEXT NOT NULL CHECK(type IN ('venta','compra','ajuste','merma')),
  qty REAL NOT NULL,                                -- con signo: + entrada, - salida
  reason TEXT, sale_id INTEGER REFERENCES sales(id));
`);
