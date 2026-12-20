import { useCallback, useEffect, useState } from 'react';
import { Alerta, Estado, Tabla, formatoFecha, llamarApi, textoResultado } from '../../compartido/api.jsx';

const ETAPAS = {
  RECAUDACION: 'Recaudación del día',
  DEVENGO: 'Devengo de intereses',
  MORA: 'Cálculo de mora',
  CLASIFICACION: 'Clasificación de cartera',
  PROVISIONES: 'Provisiones',
  FOTOGRAFIA: 'Fotografía de cartera',

};

export default function CierreDiaPagina() {
  const [fecha, setFecha] = useState(null);
  const [cierres, setCierres] = useState(null);
  const [abierto, setAbierto] = useState(null);
  const [ejecutando, setEjecutando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  const cargar = useCallback(async () => {
    try {
      const [f, c] = await Promise.all([llamarApi('/fecha-negocio'), llamarApi('/analista/cierres-dia?size=20')]);
      setFecha(f.fechaNegocio);
      setCierres(c.content ?? []);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function ejecutar() {
    setEjecutando(true);
    setError('');
    setExito('');
    try {
      const cierre = await llamarApi('/analista/cierres-dia', { metodo: 'POST' });
      setExito(`Cierre del ${formatoFecha(cierre.fechaNegocio)}: ${cierre.estadoCierre === 'COMPLETADO' ? 'completado; la fecha de negocio avanzó al día siguiente' : 'no se completó, revise las etapas'}.`);
      setAbierto(cierre.idCierre);
      await cargar();
    } catch (e) {
      setError(e.message);
      await cargar();
    } finally {
      setEjecutando(false);
    }
  }

  return (
    <div className="bq-pagina">
      <div className="bq-titulo-pagina">
        <div>
          <h1>Cierre de día</h1>
          <p className="bq-pequeno bq-texto-2">
            Procesa en orden la recaudación, el devengo de intereses, la mora, la clasificación de cartera, las provisiones y la fotografía de cartera; al terminar, la fecha de negocio avanza un día.
          </p>
        </div>
        <div className="bq-acciones">
          <span className="bq-fecha-negocio">Fecha de negocio: <strong>{formatoFecha(fecha)}</strong></span>
          <button type="button" className="bq-btn bq-btn-primario bq-btn-sm" disabled={ejecutando || !fecha} onClick={ejecutar}>
            {ejecutando ? 'Ejecutando cierre...' : 'Ejecutar cierre del día'}
          </button>
        </div>
      </div>
      <Alerta error={error} exito={exito} />
      <section className="bq-tarjeta">
        <h2>Historial de cierres</h2>
        {cierres === null ? <p>Cargando...</p> : (
          <Tabla
            etiqueta="Cierres de día"
            vacio="Todavía no se ha ejecutado ningún cierre."
            columnas={['Fecha de negocio', 'Estado', 'Intentos', 'Duración', 'Detalle', '']}
            filas={cierres.map((c) => [
              formatoFecha(c.fechaNegocio),
              <Estado key="e" valor={c.estadoCierre} />,
              c.intentos,
              c.duracionMilisegundos == null ? '—' : `${(c.duracionMilisegundos / 1000).toFixed(1)} s`,
              c.estadoCierre === 'FALLIDO' ? 'Revise las etapas y vuelva a ejecutar el cierre.' : '',
              <button key="b" type="button" className="bq-btn bq-btn-secundario bq-btn-sm"
                onClick={() => setAbierto(abierto === c.idCierre ? null : c.idCierre)}>
                {abierto === c.idCierre ? 'Ocultar etapas' : 'Ver etapas'}
              </button>,
            ])}
          />
        )}
      </section>
      {cierres?.filter((c) => c.idCierre === abierto).map((c) => (
        <section key={c.idCierre} className="bq-tarjeta">
          <h2>Etapas del cierre del {formatoFecha(c.fechaNegocio)}</h2>
          <Tabla
            etiqueta="Etapas"
            vacio="Sin etapas registradas."
            columnas={['Etapa', 'Intento', 'Estado', 'Resultado']}
            filas={(c.ejecuciones ?? []).map((e) => [
              ETAPAS[e.etapa] ?? e.etapa, e.intento, <Estado key="s" valor={e.estado} />,
              <span key="r" className="bq-celda-texto">{e.estado === 'FALLIDA' ? 'No se completó; se reintentó automáticamente.' : textoResultado(e.resultado)}</span>,
            ])}
          />
        </section>
      ))}
    </div>
  );
}
