import { Router } from 'express';
import { z } from 'zod';
import { db } from './db.js';
import { createSale, listSales, HttpError } from './sales.js';

const r = Router();
const parse = (schema, data) => {
  const x = schema.safeParse(data);
  if (!x.success) throw new HttpError(400, x.error.issues.map(i => `${i.path.join('.') || 'dato'}: ${i.message}`).join('; '));
  return x.data;
};
// Texto seguro: recortado, acotado y sin < > ni caracteres de control
const text = n => z.string().trim().min(1).max(n).regex(/^[^<>\u0000-\u001f]*$/, 'caracteres no permitidos');
const num = z.number().finite();
const Id = z.coerce.number().int().positive();
const METHODS = ['efectivo', 'tarjeta', 'yape', 'plin'];

/* ---------- Productos y recetas ---------- */
const listProducts = () => db.prepare('SELECT * FROM products WHERE active = 1 ORDER BY category, name').all().map(p => {
  const recipe = db.prepare('SELECT r.supply_id, r.qty, s.name, s.unit, s.stock FROM recipes r JOIN supplies s ON s.id = r.supply_id WHERE r.product_id = ?').all(p.id);
  const available = recipe.length ? Math.floor(Math.min(...recipe.map(x => x.stock / x.qty))) : Math.floor(p.stock ?? 0);
  return { ...p, recipe, available };
});
const ProductBody = z.object({ name: text(80), category: text(40), price: num.min(0).max(9999), stock: num.min(0).max(100000).nullish() });

r.get('/products', (_q, res) => res.json(listProducts()));
r.post('/products', (req, res) => {
  const b = parse(ProductBody, req.body);
  const { lastInsertRowid } = db.prepare('INSERT INTO products(name,category,price,stock) VALUES (?,?,?,?)').run(b.name, b.category, b.price, b.stock ?? null);
  res.status(201).json({ id: Number(lastInsertRowid) });
});
r.put('/products/:id', (req, res) => {
  const id = parse(Id, req.params.id), b = parse(ProductBody, req.body);
  const out = db.prepare('UPDATE products SET name=?, category=?, price=?, stock=? WHERE id=? AND active=1').run(b.name, b.category, b.price, b.stock ?? null, id);
  if (!out.changes) throw new HttpError(404, 'Producto no encontrado');
  res.json({ ok: true });
});
r.delete('/products/:id', (req, res) => {
  db.prepare('UPDATE products SET active = 0 WHERE id = ?').run(parse(Id, req.params.id));
  res.json({ ok: true });
});
r.put('/products/:id/recipe', (req, res) => {
  const id = parse(Id, req.params.id);
  const { items } = parse(z.object({ items: z.array(z.object({ supplyId: Id, qty: num.positive().max(100000) })).max(30) }), req.body);
  if (new Set(items.map(i => i.supplyId)).size !== items.length) throw new HttpError(400, 'Insumo repetido en la receta');
  db.transaction(() => {
    db.prepare('DELETE FROM recipes WHERE product_id = ?').run(id);
    for (const i of items) db.prepare('INSERT INTO recipes(product_id,supply_id,qty) VALUES (?,?,?)').run(id, i.supplyId, i.qty);
  })();
  res.json({ ok: true });
});

/* ---------- Insumos y movimientos ---------- */
const SupplyBody = z.object({ name: text(80), unit: z.enum(['g', 'ml', 'und']), stock: num.min(0).max(1e7), minStock: num.min(0).max(1e7) });
r.get('/supplies', (_q, res) => res.json(db.prepare('SELECT * FROM supplies ORDER BY name').all()));
r.post('/supplies', (req, res) => {
  const b = parse(SupplyBody, req.body);
  const { lastInsertRowid } = db.prepare('INSERT INTO supplies(name,unit,stock,min_stock) VALUES (?,?,?,?)').run(b.name, b.unit, b.stock, b.minStock);
  db.prepare("INSERT INTO inventory_movements(supply_id,type,qty,reason) VALUES (?,'ajuste',?,'Stock inicial')").run(lastInsertRowid, b.stock);
  res.status(201).json({ id: Number(lastInsertRowid) });
});
r.put('/supplies/:id', (req, res) => {
  const id = parse(Id, req.params.id), b = parse(SupplyBody.pick({ name: true, unit: true, minStock: true }), req.body);
  const out = db.prepare('UPDATE supplies SET name=?, unit=?, min_stock=? WHERE id=?').run(b.name, b.unit, b.minStock, id);
  if (!out.changes) throw new HttpError(404, 'Insumo no encontrado');
  res.json({ ok: true });
});
r.delete('/supplies/:id', (req, res) => {
  const id = parse(Id, req.params.id);
  if (db.prepare('SELECT 1 FROM recipes WHERE supply_id = ?').get(id)) throw new HttpError(409, 'El insumo se usa en recetas; quítalo de ellas primero');
  if (db.prepare('SELECT 1 FROM inventory_movements WHERE supply_id = ? AND type <> ?').get(id, 'ajuste')) throw new HttpError(409, 'El insumo tiene movimientos registrados y no puede eliminarse');
  db.transaction(() => { db.prepare('DELETE FROM inventory_movements WHERE supply_id = ?').run(id); db.prepare('DELETE FROM supplies WHERE id = ?').run(id); })();
  res.json({ ok: true });
});
r.post('/supplies/:id/movements', (req, res) => {
  const id = parse(Id, req.params.id);
  const b = parse(z.object({ type: z.enum(['compra', 'ajuste', 'merma']), qty: num.refine(v => v !== 0, 'no puede ser 0').refine(v => Math.abs(v) <= 1e7), reason: text(120).optional() }), req.body);
  if (b.type !== 'ajuste' && b.qty < 0) throw new HttpError(400, 'qty: use un valor positivo (solo "ajuste" admite negativos)');
  const delta = b.type === 'merma' ? -b.qty : b.qty;
  db.transaction(() => {
    const s = db.prepare('SELECT stock FROM supplies WHERE id = ?').get(id);
    if (!s) throw new HttpError(404, 'Insumo no encontrado');
    if (s.stock + delta < 0) throw new HttpError(409, 'El movimiento dejaría el stock en negativo');
    db.prepare('UPDATE supplies SET stock = stock + ? WHERE id = ?').run(delta, id);
    db.prepare('INSERT INTO inventory_movements(supply_id,type,qty,reason) VALUES (?,?,?,?)').run(id, b.type, delta, b.reason ?? null);
  })();
  res.status(201).json({ ok: true });
});

/* ---------- Ventas ---------- */
r.post('/sales', (req, res) => {
  const b = parse(z.object({
    paymentMethod: z.enum(METHODS),
    items: z.array(z.object({ productId: Id.or(z.number().int().positive()), qty: z.number().int().min(1).max(99), note: text(120).optional() })).min(1).max(50),
  }), req.body);
  res.status(201).json(createSale(b.items, b.paymentMethod));
});
r.get('/sales', (req, res) => {
  const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'use AAAA-MM-DD').optional();
  res.json(listSales(parse(z.object({ from: date, to: date, method: z.enum(METHODS).optional() }), req.query)));
});

export default r;
