import { Routes, Route } from 'react-router-dom';
import NavbarHeader from './components/NavbarHeader';
import SiteFooter from './components/SiteFooter';
import CookieConsentBanner from './components/CookieConsentBanner';
import Pos from './pages/Pos';
import Inventory from './pages/Inventory';
import Sales from './pages/Sales';
import Terms from './pages/Terms';

export default function App() {
  return (<>
    <NavbarHeader />
    <main className="container page">
      <Routes>
        <Route path="/" element={<Pos />} />
        <Route path="/inventario" element={<Inventory />} />
        <Route path="/ventas" element={<Sales />} />
        <Route path="/terminos" element={<Terms />} />
        <Route path="*" element={<p>Página no encontrada.</p>} />
      </Routes>
    </main>
    <SiteFooter />
    <CookieConsentBanner />
  </>);
}
