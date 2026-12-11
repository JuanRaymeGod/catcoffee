import { useState } from 'react';
import { NavLink } from 'react-router-dom';
const links = [['/', 'Caja'], ['/inventario', 'Inventario'], ['/ventas', 'Ventas'], ['/terminos', 'Términos']];
export default function NavbarHeader() {
  const [open, setOpen] = useState(false);
  return (<>
    <div className="app-strip">CatCoffee · Precios en soles (S/) con IGV incluido</div>
    <header className="navbar"><div className="container navbar__in">
      <span className="navbar__logo">CatCoffee</span>
      <button className="navbar__toggle" aria-expanded={open} aria-controls="nav-menu" aria-label="Abrir menú" onClick={() => setOpen(o => !o)}>☰</button>
      <nav id="nav-menu" className={`navbar__menu${open ? ' is-open' : ''}`} aria-label="Principal">
        {links.map(([to, l]) => <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}>{l}</NavLink>)}
      </nav>
    </div></header>
  </>);
}
