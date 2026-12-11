import EditorialFeatureBlock from '../components/EditorialFeatureBlock';
const S = [
  ['alcance', '1. Alcance del servicio', 'Este sitio y sistema permiten a CatCoffee registrar pedidos, ventas y movimientos de inventario, y a sus clientes conocer la carta disponible. El uso implica la aceptación de estos términos.'],
  ['precios', '2. Precios, moneda e IGV', 'Todos los precios se expresan en soles (S/) e incluyen el Impuesto General a las Ventas (IGV) del 18%. Los comprobantes detallan subtotal (operación gravada), IGV y total a pagar. Los precios pueden cambiar sin previo aviso; rige el precio vigente al momento de la venta.'],
  ['pedidos', '3. Pedidos, entregas y cambios', 'Los pedidos se confirman al registrarse el pago y están sujetos a disponibilidad de insumos; si no hay stock suficiente el pedido se rechaza. Los productos preparados no admiten devolución, salvo error de preparación o producto en mal estado, que se repone o reembolsa.'],
  ['mermas', '4. Mermas y control de inventario', 'Las mermas, ajustes y reposiciones de insumos se registran como movimientos de inventario con fecha y motivo, y no pueden dejar el stock en negativo.'],
  ['privacidad', '5. Privacidad y cookies', 'Solo se guardan los datos necesarios para operar (ventas, productos e insumos). El sitio usa almacenamiento local del navegador únicamente para recordar el aviso de cookies; no usa cookies publicitarias ni de seguimiento.'],
  ['responsabilidad', '6. Limitación de responsabilidad', 'CatCoffee no responde por interrupciones del servicio, errores de terceros (pasarelas de pago, conectividad) ni por usos indebidos del sistema, salvo en los casos en que la ley disponga lo contrario.'],
];
export default function Terms() {
  return (<article className="stack legal">
    <EditorialFeatureBlock title="Términos y Condiciones" text="Cómo funcionan los precios, pedidos, inventario y datos en CatCoffee. Última actualización: diciembre de 2026." />
    {S.map(([id, h, t]) => <section key={id} id={id} className="card"><h2>{h}</h2><p>{t}</p></section>)}
    <p className="muted">Texto base de ejemplo: debe ser revisado por un asesor legal antes de su uso comercial.</p>
  </article>);
}
