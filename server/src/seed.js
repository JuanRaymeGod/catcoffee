import { db } from './db.js';
import { createSale } from './sales.js';

const SUPPLIES = [['Café en grano','g',5000,1000],['Leche entera','ml',10000,2000],['Leche de avena','ml',4000,1000],
  ['Vasos 12 oz','und',200,50],['Tapas','und',200,50],['Sirope de vainilla','ml',1500,300],['Harina','g',3000,500],
  ['Azúcar','g',2000,300],['Chocolate','g',1500,300],['Mantequilla','g',1000,200]];
const B = [['Café en grano',18],['Vasos 12 oz',1],['Tapas',1]], H = 'Bebidas calientes';
const PRODUCTS = [
  ['Espresso',H,7,null,B], ['Americano',H,8,null,B],
  ['Cappuccino',H,11.5,null,[...B,['Leche entera',150]]],
  ['Latte de vainilla',H,13,null,[...B,['Leche entera',250],['Sirope de vainilla',20]]],
  ['Latte de avena',H,13.5,null,[...B,['Leche de avena',250]]],
  ['Mocha',H,14,null,[...B,['Leche entera',200],['Chocolate',25]]],
  ['Brownie','Postres',9.5,null,[['Harina',60],['Chocolate',40],['Mantequilla',30],['Azúcar',30]]],
  ['Muffin de vainilla','Postres',8.5,null,[['Harina',70],['Azúcar',25],['Mantequilla',25],['Sirope de vainilla',10]]],
  ['Agua mineral','Otros',4,40,[]]];

export function seedIfEmpty() {
  if (db.prepare('SELECT COUNT(*) n FROM supplies').get().n > 0) return;
  db.transaction(() => {
    for (const [n, u, s, m] of SUPPLIES) {
      const { lastInsertRowid } = db.prepare('INSERT INTO supplies(name,unit,stock,min_stock) VALUES (?,?,?,?)').run(n, u, s, m);
      db.prepare("INSERT INTO inventory_movements(supply_id,type,qty,reason) VALUES (?,'ajuste',?,'Stock inicial')").run(lastInsertRowid, s);
    }
    for (const [n, c, pr, st, rec] of PRODUCTS) {
      const { lastInsertRowid: pid } = db.prepare('INSERT INTO products(name,category,price,stock) VALUES (?,?,?,?)').run(n, c, pr, st);
      for (const [sn, q] of rec)
        db.prepare('INSERT INTO recipes(product_id,supply_id,qty) VALUES (?,(SELECT id FROM supplies WHERE name = ?),?)').run(pid, sn, q);
    }
  })();
  const id = n => db.prepare('SELECT id FROM products WHERE name = ?').get(n).id;
  const ago = d => new Date(Date.now() - d * 864e5).toISOString().slice(0, 19).replace('T', ' ');
  createSale([{ productId: id('Latte de vainilla'), qty: 2 }, { productId: id('Brownie'), qty: 1 }], 'yape', ago(2));
  createSale([{ productId: id('Espresso'), qty: 1 }, { productId: id('Agua mineral'), qty: 1 }], 'efectivo', ago(1));
  createSale([{ productId: id('Cappuccino'), qty: 2, note: 'sin azúcar' }, { productId: id('Muffin de vainilla'), qty: 2 }], 'tarjeta', ago(0));
}
