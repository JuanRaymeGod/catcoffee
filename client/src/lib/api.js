const base = import.meta.env.VITE_API_URL || '/api';
async function req(path, method = 'GET', body) {
  const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'No se pudo conectar con el servidor');
  return data;
}
export const api = { get: p => req(p), post: (p, b) => req(p, 'POST', b), put: (p, b) => req(p, 'PUT', b), del: p => req(p, 'DELETE') };
export const money = n => `S/ ${Number(n || 0).toFixed(2)}`;
export const fmtDate = s => new Date(s.replace(' ', 'T') + 'Z').toLocaleString('es-PE', { timeZone: 'America/Lima' });
