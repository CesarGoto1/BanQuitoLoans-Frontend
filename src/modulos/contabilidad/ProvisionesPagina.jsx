import { useEffect, useState } from 'react';
import { Alerta, Operacion, Tabla, formatoDinero, formatoFecha, llamarApi, useOperaciones } from '../../compartido/api.jsx';

export default function ProvisionesPagina() {
  const [fecha, setFecha] = useState('');
  const [provisiones, setProvisiones] = useState(null);
  const [error, setError] = useState('');
  const operaciones = useOperaciones();

  useEffect(() => {
    llamarApi('/fecha-negocio').then((f) => setFecha(f.fechaNegocio)).catch((e) => setError(e.message));
  }, []);

  async function consultar(e) {
    e?.preventDefault();
    setError('');
    try {
      const datos = await llamarApi(`/analista/provisiones?fecha=${fecha}&size=100`);
      setProvisiones(datos.content ?? []);
    } catch (err) {
      setError(err.message);
    }
  }

  const total = (provisiones ?? []).reduce((s, p) => s + Number(p.provision ?? 0), 0);
  const variacion = (provisiones ?? []).reduce((s, p) => s + Number(p.variacion ?? 0), 0);

  return (
    <div className="bq-pagina">
      <div className="bq-titulo-pagina">
        <div>
          <h1>Provisiones de cartera</h1>
          <p className="bq-pequeno bq-texto-2">Provisión constituida por operación según el tramo de mora, y su variación diaria contabilizada en el cierre.</p>
        </div>
      </div>
      <form className="bq-tarjeta bq-filtros" onSubmit={consultar}>
        <label className="bq-campo">
          <span className="bq-label">Fecha de negocio</span>
          <input className="bq-input" type="date" required value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </label>
        <div className="bq-acciones"><button className="bq-btn bq-btn-primario" type="submit">Consultar</button></div>
      </form>
      <Alerta error={error} />
      {provisiones ? (
        <section className="bq-tarjeta">
          <h2>Provisiones al {formatoFecha(fecha)}</h2>
          <div className="bq-cifras">
            <div className="bq-cifra"><span className="bq-etiqueta">Operaciones</span><strong>{provisiones.length}</strong></div>
            <div className="bq-cifra"><span className="bq-etiqueta">Provisión total</span><strong>{formatoDinero(total)}</strong></div>
            <div className="bq-cifra"><span className="bq-etiqueta">Variación del día</span><strong>{formatoDinero(variacion)}</strong></div>
          </div>
          <Tabla
            etiqueta="Provisiones"
            vacio="Todavía no hay provisiones para esa fecha: se calculan al ejecutar el cierre de ese día. Prueba con una fecha ya cerrada."
            columnas={['Operación', 'Saldo de capital', '% de provisión', 'Provisión', 'Variación del día']}
            filas={provisiones.map((p) => [<Operacion key="o" id={p.idOperacion} mapa={operaciones} />, formatoDinero(p.saldoBase), `${(Number(p.porcentaje) * 100).toFixed(2)} %`,
              formatoDinero(p.provision), formatoDinero(p.variacion)])}
          />
        </section>
      ) : null}
    </div>
  );
}
