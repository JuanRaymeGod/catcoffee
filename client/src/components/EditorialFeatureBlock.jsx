export default function EditorialFeatureBlock({ title, text, reversed = false, children }) {
  return (
    <section className={`feature${reversed ? ' is-reversed' : ''}`}>
      <div className="feature__copy"><h1>{title}</h1><p>{text}</p>{children}</div>
      <div className="feature__art" aria-hidden="true">☕</div>
    </section>
  );
}
