import { useState } from 'react';
import { api, money, fmtDate } from '../lib/api';
import { useFetch } from '../hooks/useFetch';
import ActionButton from '../components/ActionButton';

const METHODS = ['efectivo', 'tarjeta', 'yape', 'plin'];

export default function Pos() {
  const { data: products, error, reload } = useFetch('/products');
  const [cat, setCat] = useState('Todas');
  const [q, setQ] = useState('');
  const [cart, setCart] = useState([]);
  const [method, setMethod] = useState('efectivo');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const all = products || [];
  const cats = ['Todas', ...new Set(all.map(p => p.category))];
  const list = all.filter(p => (cat === 'Todas' || p.category === cat) && p.name.toLowerCase().includes(q.trim().toLowerCase()));

  const add = p => setCart(c => c.some(x => x.id === p.id)
    ? c.map(x => x.id === p.id ? { ...x, qty: Math.min(x.qty + 1, x.max, 99) } : x)
    : [...c, { id: p.id, name: p.name, price: p.price, max: p.available, qty: 1, note: '' }]);
  const step = (id, d) => setCart(c => c.map(x => x.id === id ? { ...x, qty: Math.max(0, Math.min(x.qty + d, x.max, 99)) } : x).filter(x => x.qty > 0));
  const note = (id, v) => setCart(c => c.map(x => x.id === id ? { ...x, note: v.slice(0, 120) } : x));

  const total = cart.reduce((s, x) => s + x.price * x.qty, 0);
  const subtotal = total / 1.18;

  const pay = async () => {
    setBusy(true); setErr('');
    try {
      const s = await api.post('/sales', { paymentMethod: method, items: cart.map(x => ({ productId: x.id, qty: x.qty, note: x.note.trim() || undefined })) });
      setReceipt(s); setCart([]);
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); reload(); }
  };

  return (<div className="pos">
    <section aria-label="Catálogo">
      <h1>Caja</h1>
      <div className="toolbar">
        <input type="search" aria-label="Buscar producto" placeholder="Buscar producto…" value={q} onChange={e => setQ(e.target.value)} maxLength={60} />
        <div className="chips">{cats.map(c => <button key={c} className={`chip${c === cat ? ' is-active' : ''}`} aria-pressed={c === cat} onClick={() => setCat(c)}>{c}</button>)}</div>
      </div>
      {error && <p className="msg msg--error" role="alert">{error}</p>}
      <div className="product-grid">
        {list.map(p => (
          <button key={p.id} className="card product" disabled={p.available < 1} onClick={() => add(p)}>
            <strong>{p.name}</strong>
            <span>{money(p.price)}</span>
            <span className={`badge badge--${p.available < 1 ? 'error' : p.available <= 5 ? 'warning' : 'success'}`}>{p.available < 1 ? 'Agotado' : `Disponibles: ${p.available}`}</span>
          </button>
        ))}
        {!error && products && !list.length && <p>No hay productos que coincidan con la búsqueda.</p>}
      </div>
    </section>

    <aside className="card cart" aria-label="Carrito">
      <h2>Pedido</h2>
      {!cart.length && <p className="muted">Toca un producto para agregarlo al pedido.</p>}
      <ul className="cart__list">
        {cart.map(x => (<li key={x.id}>
          <div className="cart__row"><span>{x.name}</span><span>{money(x.price * x.qty)}</span></div>
          <div className="cart__row">
            <div className="stepper"><button aria-label={`Quitar uno de ${x.name}`} onClick={() => step(x.id, -1)}>−</button><span aria-live="polite">{x.qty}</span><button aria-label={`Agregar uno de ${x.name}`} onClick={() => step(x.id, 1)} disabled={x.qty >= x.max}>+</button></div>
            <input aria-label={`Nota para ${x.name}`} placeholder="Ej: grande, sin azúcar, leche de avena" value={x.note} onChange={e => note(x.id, e.target.value)} />
          </div>
        </li>))}
      </ul>
      <dl className="totals">
        <div><dt>Subtotal (op. gravada)</dt><dd>{money(subtotal)}</dd></div>
        <div><dt>IGV (18%)</dt><dd>{money(total - subtotal)}</dd></div>
        <div className="totals__grand"><dt>Total a pagar</dt><dd>{money(total)}</dd></div>
      </dl>
      <label>Método de pago
        <select value={method} onChange={e => setMethod(e.target.value)}>{METHODS.map(m => <option key={m} value={m}>{m[0].toUpperCase() + m.slice(1)}</option>)}</select>
      </label>
      {err && <p className="msg msg--error" role="alert">{err}</p>}
      <ActionButton disabled={!cart.length || busy} onClick={pay}>{busy ? 'Registrando…' : 'Cobrar'}</ActionButton>
    </aside>

    {receipt && (<div className="modal" role="dialog" aria-modal="true" aria-label="Comprobante">
      <div className="card modal__box">
        <h2>Venta registrada · {receipt.ticket}</h2>
        <p className="muted">{fmtDate(receipt.created_at)} · {receipt.payment_method}</p>
        <ul className="cart__list">{receipt.items.map(i => <li key={i.id} className="cart__row"><span>{i.qty} × {i.name}{i.note ? ` (${i.note})` : ''}</span><span>{money(i.qty * i.unit_price)}</span></li>)}</ul>
        <dl className="totals">
          <div><dt>Subtotal (op. gravada)</dt><dd>{money(receipt.subtotal)}</dd></div>
          <div><dt>IGV (18%)</dt><dd>{money(receipt.igv)}</dd></div>
          <div className="totals__grand"><dt>Total pagado</dt><dd>{money(receipt.total)}</dd></div>
        </dl>
        <ActionButton onClick={() => setReceipt(null)}>Nueva venta</ActionButton>
      </div>
    </div>)}
  </div>);
}
