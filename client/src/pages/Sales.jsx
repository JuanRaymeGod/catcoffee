import { useState } from 'react';
import { money, fmtDate } from '../lib/api';
import { useFetch } from '../hooks/useFetch';

export default function Sales() {
  const [f, setF] = useState({ from: '', to: '', method: '' });
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
  const { data, error, loading } = useFetch('/sales' + (qs ? `?${qs}` : ''));
  const set = k => e => setF(s => ({ ...s, [k]: e.target.value }));
  const m = data?.metrics;
  return (<div className="stack">
    <h1>Historial y reportes de ventas</h1>
    <div className="card form form--row">
      <label>Desde<input type="date" value={f.from} onChange={set('from')} /></label>
      <label>Hasta<input type="date" value={f.to} onChange={set('to')} /></label>
      <label>Método<select value={f.method} onChange={set('method')}><option value="">Todos</option><option value="efectivo">Efectivo</option><option value="tarjeta">Tarjeta</option><option value="yape">Yape</option><option value="plin">Plin</option></select></label>
    </div>
    {error && <p className="msg msg--error" role="alert">{error}</p>}
    {loading && <p>Cargando…</p>}
    {m && (<>
      <div className="metrics">
        <div className="card"><span className="muted">Órdenes</span><strong>{m.orders}</strong></div>
        <div className="card"><span className="muted">Ventas brutas (con IGV)</span><strong>{money(m.gross)}</strong></div>
        <div className="card"><span className="muted">Ventas netas (sin IGV)</span><strong>{money(m.net)}</strong></div>
        <div className="card"><span className="muted">IGV acumulado</span><strong>{money(m.igv)}</strong></div>
      </div>
      <div className="card"><h2>Más vendidos</h2>{m.top.length ? <ol>{m.top.map(t => <li key={t.name}>{t.name}: {t.qty} und</li>)}</ol> : <p className="muted">Sin ventas en el período.</p>}</div>
      <div className="card table-wrap"><table>
        <thead><tr><th>Ticket</th><th>Fecha</th><th>Pago</th><th>Subtotal</th><th>IGV</th><th>Total</th><th>Detalle</th></tr></thead>
        <tbody>{data.sales.map(s => (<tr key={s.id}><td>{s.ticket}</td><td>{fmtDate(s.created_at)}</td><td>{s.payment_method}</td><td>{money(s.subtotal)}</td><td>{money(s.igv)}</td><td>{money(s.total)}</td>
          <td><details><summary>{s.items.length} ítem(s)</summary><ul>{s.items.map(i => <li key={i.id}>{i.qty} × {i.name} — {money(i.unit_price)}{i.note ? ` (${i.note})` : ''}</li>)}</ul></details></td></tr>))}</tbody>
      </table></div>
    </>)}
  </div>);
}
