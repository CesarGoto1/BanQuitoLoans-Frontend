import { useState } from 'react';
import { Alerta, Tabla, formatoDinero, formatoFecha, llamarApi } from '../../../compartido/api.jsx';

const pct = (v) => (v == null ? '—' : `${Number(v).toFixed(2)} %`);

export default function EfectividadCobroPagina() {
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  async function consultar(e) {
    e.preventDefault();
    setError('');
    setDatos(null);
    setCargando(true);
    try {
      setDatos(await llamarApi(`/analista/reportes/efectividad-cobro?fechaDesde=${desde}&fechaHasta=${hasta}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="bq-pagina">
      <div className="bq-titulo-pagina">
        <div>
          <h1>Efectividad del cobro</h1>
          <p className="bq-pequeno bq-texto-2">Cuánto de lo exigible se cobró en el periodo, por débito preventivo y por recaudación de archivo.</p>
        </div>
      </div>
      <form className="bq-tarjeta bq-formulario" onSubmit={consultar}>
        <div className="bq-fila">
          <label className="bq-campo"><span className="bq-label">Desde</span>
            <input className="bq-input" type="date" required value={desde} onChange={(e) => setDesde(e.target.value)} /></label>
          <label className="bq-campo"><span className="bq-label">Hasta</span>
            <input className="bq-input" type="date" required value={hasta} onChange={(e) => setHasta(e.target.value)} /></label>
        </div>
        <div className="bq-acciones">
          <button className="bq-btn bq-btn-primario" disabled={cargando || !desde || !hasta}>{cargando ? 'Consultando…' : 'Consultar reporte'}</button>
        </div>
      </form>
      <Alerta error={error} />
      {datos ? (
        <>
          <section className="bq-tarjeta">
            <h2>Periodo {formatoFecha(datos.fechaDesde)} a {formatoFecha(datos.fechaHasta)}</h2>
            <div className="bq-cifras">
              <div className="bq-cifra bq-cifra-destacada"><span className="bq-etiqueta">Efectividad del débito (monto)</span><strong>{pct(datos.debito.porcentajeMontoCobrado)}</strong></div>
              <div className="bq-cifra"><span className="bq-etiqueta">Órdenes cobradas completas</span><strong>{pct(datos.debito.porcentajeOrdenesCompletadas)}</strong></div>
              <div className="bq-cifra"><span className="bq-etiqueta">Total cobrado</span><strong>{formatoDinero(datos.montoTotalCobrado)}</strong></div>
            </div>
          </section>
          <section className="bq-tarjeta">
            <h2>Débito preventivo</h2>
            <Tabla etiqueta="Débito preventivo" columnas={['Concepto', 'Valor']} filas={[
              ['Órdenes de cobro', datos.debito.ordenes],
              ['Completadas', datos.debito.completadas],
              ['Pago parcial', datos.debito.parciales],
              ['Sin fondos', datos.debito.sinFondos],
              ['Fallidas', datos.debito.fallidas],
              ['Monto exigible', formatoDinero(datos.debito.montoExigible)],
              ['Monto cobrado', formatoDinero(datos.debito.montoCobrado)],
            ]} />
          </section>
          <section className="bq-tarjeta">
            <h2>Recaudación por archivo</h2>
            <Tabla etiqueta="Recaudación" columnas={['Concepto', 'Valor']} filas={[
              ['Registros recibidos', datos.recaudacion.registros],
              ['Registros aceptados', datos.recaudacion.aceptados],
              ['Aceptación', pct(datos.recaudacion.porcentajeAceptados)],
              ['Monto recaudado', formatoDinero(datos.recaudacion.montoRecaudado)],
            ]} />
          </section>
        </>
      ) : null}
    </main>
  );
}
