# CatCoffee · Ventas e Inventario

```
catcoffee/
├── server/            API REST (Node + Express + SQLite)
│   ├── .env.example   PORT, CLIENT_ORIGIN, DB_FILE
│   └── src/  index.js (seguridad/errores) · routes.js (validación zod) · sales.js (IGV, venta transaccional, reportes)
│             db.js (esquema) · seed.js (datos de ejemplo)
└── client/            React + Vite
    └── src/  pages/ (Pos, Inventory, Sales, Terms) · components/ · hooks/ · lib/api.js · styles/{tokens,base,layout,components}
```

## Ejecutar (dos terminales)
```
cd server && npm install && npm start     # http://localhost:4000/api  (crea y siembra catcoffee.db)
cd client && npm install && npm run dev   # http://localhost:5173  (proxy /api -> :4000)
```
Requiere Node 18+.

## Modelo de datos
supplies(insumos) · products · recipes(product_id, supply_id, qty) · sales(subtotal, igv, total) · sale_items · inventory_movements(venta/compra/ajuste/merma, qty con signo).
Productos sin receta usan `products.stock`.

## IGV
Precios de lista incluyen IGV: subtotal = total / 1.18, IGV = total − subtotal (redondeo a 2 decimales), calculado en el servidor.

## Seguridad
Consultas parametrizadas · validación zod · texto sin `<>`/control · React escapa la salida · helmet, CORS por origen, rate-limit, body 50 kb · errores genéricos (sin stack/BD) · precios y totales recalculados en servidor · venta y descuento de stock en una sola transacción.
Pendiente antes de producción: autenticación/roles, HTTPS, backups.
