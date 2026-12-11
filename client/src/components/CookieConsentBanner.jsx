import { useState } from 'react';
import { Link } from 'react-router-dom';
import ActionButton from './ActionButton';
const read = () => { try { return localStorage.getItem('cc-consent'); } catch { return null; } };
export default function CookieConsentBanner() {
  const [show, setShow] = useState(() => !read());
  const accept = () => { try { localStorage.setItem('cc-consent', '1'); } catch { /* sin almacenamiento */ } setShow(false); };
  if (!show) return null;
  return (<div className="cookie" role="dialog" aria-label="Aviso de cookies">
    <p>Usamos almacenamiento local solo para recordar esta preferencia. Más en <Link to="/terminos#privacidad">Privacidad y cookies</Link>.</p>
    <ActionButton onClick={accept}>Entendido</ActionButton>
  </div>);
}
