import { useState } from 'react';
import { api } from '../lib/api';
import { useFetch } from '../hooks/useFetch';
import ActionButton from '../components/ActionButton';

const status = s => s.stock <= 0 ? ['Agotado', 'error'] : s.stock <= s.min_stock ? ['Stock bajo', 'warning'] : ['Disponible', 'success'];

export default function Inventory() {
  const sup = useFetch('/supplies');
  const prod = useFetch('/products');
  const [msg, setMsg] = useState('');
  const [editId, setEditId] = useState(null);
  const [rows, setRows] = useState([]);
  const supplies = sup.data || [], products = prod.data || [];

  const run = async fn => { setMsg(''); try { await fn(); } catch (e) { setMsg(e.message); } sup.reload(); prod.reload(); };
  const submit = fn => e => { e.preventDefault(); const form = e.target, f = new FormData(form); run(async () => { await fn(f); form.reset(); }); };

  const addSupply = submit(f => api.post('/supplies', { name: f.get('name'), unit: f.get('unit'), stock: Number(f.get('stock')), minStock: Number(f.get('min')) }));
  const move = submit(f => api.post(`/supplies/${f.get('supply')}/movements`, { type: f.get('type'), qty: Number(f.get('qty')), reason: f.get('reason') || undefined }));
  const addProduct = submit(f => api.post('/products', { name: f.get('name'), category: f.get('category'), price: Number(f.get('price')), stock: f.get('stock') === '' ? null : Number(f.get('stock')) }));

  const edit = p => { setEditId(p.id); setRows(p.recipe.map(r => ({ supplyId: String(r.supply_id), qty: String(r.qty) }))); };
  const saveRecipe = () => run(async () => {
    await api.put(`/products/${editId}/recipe`, { items: rows.filter(r => r.supplyId && Number(r.qty) > 0).map(r => ({ supplyId: Number(r.supplyId), qty: Number(r.qty) })) });
    setEditId(null);
  });
  const setRow = (i, k, v) => setRows(rs => rs.map((r, j) => j === i ? { ...r, [k]: v } : r));

  return (<div className="stack">
    <h1>Inventario, productos y recetas</h1>
    {(msg || sup.error || prod.error) && <p className="msg msg--error" role="alert">{msg || sup.error || prod.error}</p>}

    <section className="card" aria-labelledby="h-sup">
      <h2 id="h-sup">Insumos</h2>
      <div className="table-wrap"><table>
        <thead><tr><th>Insumo</th><th>Stock</th><th>Mínimo</th><th>Estado</th><th></th></tr></thead>
        <tbody>{supplies.map(s => { const [l, k] = status(s); return (
          <tr key={s.id}><td>{s.name}</td><td>{s.stock} {s.unit}</td><td>{s.min_stock} {s.unit}</td><td><span className={`badge badge--${k}`}>{l}</span></td>
            <td><button className="link-btn" onClick={() => window.confirm(`¿Eliminar "${s.name}"?`) && run(() => api.del(`/supplies/${s.id}`))}>Eliminar</button></td></tr>); })}</tbody>
      </table></div>
      <div className="forms">
        <form onSubmit={addSupply} className="form"><h3>Nuevo insumo</h3>
          <input name="name" placeholder="Nombre" required maxLength={80} aria-label="Nombre del insumo" />
          <select name="unit" aria-label="Unidad"><option>g</option><option>ml</option><option>und</option></select>
          <input name="stock" type="number" min="0" step="any" placeholder="Stock inicial" required aria-label="Stock inicial" />
          <input name="min" type="number" min="0" step="any" placeholder="Stock mínimo" required aria-label="Stock mínimo" />
          <ActionButton type="submit">Agregar insumo</ActionButton></form>
        <form onSubmit={move} className="form"><h3>Compra, ajuste o merma</h3>
          <select name="supply" required aria-label="Insumo">{supplies.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          <select name="type" aria-label="Tipo de movimiento"><option value="compra">Compra / reposición (+)</option><option value="merma">Merma (−)</option><option value="ajuste">Ajuste (+ o −)</option></select>
          <input name="qty" type="number" step="any" placeholder="Cantidad" required aria-label="Cantidad" />
          <input name="reason" placeholder="Motivo (opcional)" maxLength={120} aria-label="Motivo" />
          <ActionButton type="submit">Registrar movimiento</ActionButton></form>
      </div>
    </section>

    <section className="card" aria-labelledby="h-prod">
      <h2 id="h-prod">Productos y recetas</h2>
      <ul className="plist">{products.map(p => (<li key={p.id}>
        <div className="cart__row"><strong>{p.name}</strong><span className="muted">{p.category} · S/ {p.price.toFixed(2)}</span></div>
        {editId === p.id ? (<div className="recipe">
          {rows.map((r, i) => (<div className="recipe__row" key={i}>
            <select aria-label="Insumo" value={r.supplyId} onChange={e => setRow(i, 'supplyId', e.target.value)}><option value="">Elegir insumo…</option>{supplies.map(s => <option key={s.id} value={s.id}>{s.name} ({s.unit})</option>)}</select>
            <input aria-label="Cantidad por unidad" type="number" min="0" step="any" value={r.qty} onChange={e => setRow(i, 'qty', e.target.value)} />
            <button className="link-btn" onClick={() => setRows(rs => rs.filter((_, j) => j !== i))}>Quitar</button></div>))}
          <div className="recipe__row"><ActionButton variant="outline" onClick={() => setRows(rs => [...rs, { supplyId: '', qty: '' }])}>Agregar insumo</ActionButton><ActionButton onClick={saveRecipe}>Guardar receta</ActionButton><ActionButton variant="ghost" onClick={() => setEditId(null)}>Cancelar</ActionButton></div>
        </div>) : (<>
          <p className="muted">{p.recipe.length ? p.recipe.map(r => `${r.name} ${r.qty}${r.unit}`).join(' · ') : `Sin receta · stock directo: ${p.stock ?? 0} und`}</p>
          <p><span className={`badge badge--${p.available < 1 ? 'error' : p.available <= 5 ? 'warning' : 'success'}`}>{p.available < 1 ? 'Agotado' : `Se pueden preparar: ${p.available}`}</span>{' '}
            <button className="link-btn" onClick={() => edit(p)}>Editar receta</button>{' '}
            <button className="link-btn" onClick={() => window.confirm(`¿Desactivar "${p.name}"?`) && run(() => api.del(`/products/${p.id}`))}>Eliminar</button></p></>)}
      </li>))}</ul>
      <form onSubmit={addProduct} className="form"><h3>Nuevo producto</h3>
        <input name="name" placeholder="Nombre" required maxLength={80} aria-label="Nombre del producto" />
        <input name="category" placeholder="Categoría" required maxLength={40} aria-label="Categoría" />
        <input name="price" type="number" min="0" step="0.01" placeholder="Precio S/ (con IGV)" required aria-label="Precio" />
        <input name="stock" type="number" min="0" step="1" placeholder="Stock directo (solo si no tiene receta)" aria-label="Stock directo" />
        <ActionButton type="submit">Crear producto</ActionButton></form>
    </section>
  </div>);
}
