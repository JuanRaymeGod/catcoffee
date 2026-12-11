import { useState } from 'react';
import { Link } from 'react-router-dom';
function Col({ title, children }) {
  const [open, setOpen] = useState(false);
  return (<div className={`footer__col${open ? ' is-open' : ''}`}>
    <button className="footer__head" aria-expanded={open} onClick={() => setOpen(o => !o)}>{title}<span aria-hidden="true">{open ? '−' : '+'}</span></button>
    <ul>{children}</ul>
  </div>);
}
export default function SiteFooter() {
  return (<footer className="footer"><div className="container footer__grid">
    <Col title="Operación"><li><Link to="/">Caja</Link></li><li><Link to="/inventario">Inventario y recetas</Link></li><li><Link to="/ventas">Ventas y reportes</Link></li></Col>
    <Col title="Legal"><li><Link to="/terminos">Términos y Condiciones</Link></li><li><Link to="/terminos#privacidad">Privacidad y cookies</Link></li></Col>
    <Col title="CatCoffee"><li>Cafetería artesanal</li><li>Todos los precios incluyen IGV (18%)</li></Col>
  </div><p className="container footer__copy">© {new Date().getFullYear()} CatCoffee</p></footer>);
}
