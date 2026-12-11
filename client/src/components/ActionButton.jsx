import { Link } from 'react-router-dom';
export default function ActionButton({ variant = 'primary', to, className = '', ...p }) {
  const c = `btn btn--${variant} ${className}`.trim();
  return to ? <Link to={to} className={c} {...p} /> : <button type="button" className={c} {...p} />;
}
export const OutlineLinkButton = p => <ActionButton variant="outline" {...p} />;
