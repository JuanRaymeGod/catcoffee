import { db } from './db.js';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
export const IGV_RATE = 0.18;
// Los precios de lista incluyen IGV: subtotal (op. gravada) = total / 1.18
export const totals = sum => {
  const total = r2(sum), subtotal = r2(total / (1 + IGV_RATE));
  return { subtotal, igv: r2(total - subtotal), total };
};

const qProduct = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1');
const qRecipe = db.prepare('SELECT supply_id, qty FROM recipes WHERE product_id = ?');
const qSupply = db.prepare('SELECT * FROM supplies WHERE id = ?');

export function getSale(id) {
  const s = db.prepare('SELECT * FROM sales WHERE id = ?').get(id);
  if (s) s.items = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?').all(id);
  return s;
}

/** Registra una venta. Precios, IGV y stock se calculan y validan SIEMPRE en el servidor. */
export function createSale(items, paymentMethod, createdAt = null) {
  return db.transaction(() => {
    const supplyNeeds = new Map(), directNeeds = new Map(), lines = [];
    let sum = 0;
    for (const it of items) {
      const p = qProduct.get(it.productId);
      if (!p) throw new HttpError(400, `El producto ${it.productId} no existe o está inactivo`);
      const recipe = qRecipe.all(p.id);
      if (recipe.length) for (const r of recipe) supplyNeeds.set(r.supply_id, (supplyNeeds.get(r.supply_id) || 0) + r.qty * it.qty);
      else directNeeds.set(p.id, { p, qty: (directNeeds.get(p.id)?.qty || 0) + it.qty });
      sum += p.price * it.qty;
      lines.push({ p, qty: it.qty, note: it.note ?? null });
    }
    for (const [sid, need] of supplyNeeds) {
      const s = qSupply.get(sid);
      if (s.stock < need) throw new HttpError(409, `Stock insuficiente de "${s.name}": se necesitan ${need} ${s.unit} y quedan ${s.stock} ${s.unit}`);
    }
    for (const { p, qty } of directNeeds.values())
      if ((p.stock ?? 0) < qty) throw new HttpError(409, `Stock insuficiente de "${p.name}": quedan ${p.stock ?? 0} und`);

    const t = totals(sum);
    const { lastInsertRowid } = createdAt
      ? db.prepare('INSERT INTO sales(created_at,payment_method,subtotal,igv,total) VALUES (?,?,?,?,?)').run(createdAt, paymentMethod, t.subtotal, t.igv, t.total)
      : db.prepare('INSERT INTO sales(payment_method,subtotal,igv,total) VALUES (?,?,?,?)').run(paymentMethod, t.subtotal, t.igv, t.total);
    const saleId = Number(lastInsertRowid);
    db.prepare('UPDATE sales SET ticket = ? WHERE id = ?').run(`T-${String(saleId).padStart(6, '0')}`, saleId);

    const insItem = db.prepare('INSERT INTO sale_items(sale_id,product_id,name,qty,unit_price,note) VALUES (?,?,?,?,?,?)');
    for (const l of lines) insItem.run(saleId, l.p.id, l.p.name, l.qty, l.p.price, l.note);

    const mov = db.prepare("INSERT INTO inventory_movements(supply_id,product_id,type,qty,reason,sale_id) VALUES (?,?,'venta',?,?,?)");
    for (const [sid, need] of supplyNeeds) {
      db.prepare('UPDATE supplies SET stock = stock - ? WHERE id = ?').run(need, sid);
      mov.run(sid, null, -need, 'Salida por venta', saleId);
    }
    for (const { p, qty } of directNeeds.values()) {
      db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').run(qty, p.id);
      mov.run(null, p.id, -qty, 'Salida por venta', saleId);
    }
    return getSale(saleId);
  })();
}

// Fechas en hora de Lima (UTC-5)
export function listSales({ from, to, method } = {}) {
  const w = [], p = [];
  if (from) { w.push("date(s.created_at,'-5 hours') >= ?"); p.push(from); }
  if (to) { w.push("date(s.created_at,'-5 hours') <= ?"); p.push(to); }
  if (method) { w.push('s.payment_method = ?'); p.push(method); }
  const where = w.length ? 'WHERE ' + w.join(' AND ') : '';
  const sales = db.prepare(`SELECT s.* FROM sales s ${where} ORDER BY s.id DESC LIMIT 500`).all(...p);
  const qi = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?');
  sales.forEach(s => { s.items = qi.all(s.id); });
  const metrics = db.prepare(`SELECT COUNT(*) orders, COALESCE(SUM(s.total),0) gross, COALESCE(SUM(s.subtotal),0) net, COALESCE(SUM(s.igv),0) igv FROM sales s ${where}`).get(...p);
  metrics.top = db.prepare(`SELECT i.name, SUM(i.qty) qty FROM sale_items i JOIN sales s ON s.id = i.sale_id ${where} GROUP BY i.name ORDER BY qty DESC LIMIT 5`).all(...p);
  return { sales, metrics };
}
