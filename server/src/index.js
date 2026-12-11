import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import routes from './routes.js';
import { seedIfEmpty } from './seed.js';
import { HttpError } from './sales.js';

seedIfEmpty();
const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',') }));
app.use(rateLimit({ windowMs: 60_000, limit: 300 }));
app.use(express.json({ limit: '50kb' }));
app.use('/api', routes);
app.use((_q, res) => res.status(404).json({ error: 'Recurso no encontrado' }));
// Manejo de errores: nunca se expone stack ni detalle de la BD
app.use((err, _q, res, _n) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido' });
  if (String(err.code || '').startsWith('SQLITE_CONSTRAINT')) return res.status(409).json({ error: 'La operación viola una regla de datos' });
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});
const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`CatCoffee API en http://localhost:${port}/api`));
