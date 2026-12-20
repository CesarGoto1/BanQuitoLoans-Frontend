import { useEffect, useState } from 'react';
import { Alerta, Estado, formatoDinero, formatoFecha, llamarApi } from '../../compartido/api.jsx';
import TablaAmortizacion from './TablaAmortizacion.jsx';

export default function MisCreditosPagina() {
  const [operaciones, setOperaciones] = useState(null);
  const [seleccionada, setSeleccionada] = useState(null);
  const [cuotas, setCuotas] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    llamarApi('/operaciones?size=50')
      .then((datos) => {
        const lista = [...(datos.content ?? datos)].sort((x, y) =>
          Number(x.estadoCartera === 'CANCELADA') - Number(y.estadoCartera === 'CANCELADA'));
        setOperaciones(lista);
        if (lista.length > 0) setSeleccionada(lista[0].numeroOperacion);
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!seleccionada) return;
    setCuotas(null);
    llamarApi(`/operaciones/${encodeURIComponent(seleccionada)}/cuotas`).then(setCuotas).catch((e) => setError(e.message));
  }, [seleccionada]);

  const operacion = operaciones?.find((o) => o.numeroOperacion === seleccionada);
  const proxima = cuotas?.find((c) => c.estadoCuota === 'PENDIENTE' || c.estadoCuota === 'PAGO_PARCIAL');

  return (
    <main className="bq-pagina">
      <div className="bq-titulo-pagina">
        <div>
          <h1>Mis créditos</h1>
          <p className="bq-pequeno bq-texto-2">Tus préstamos BanQuito, la próxima cuota y la tabla de amortización completa.</p>
        </div>
      </div>
      <Alerta error={error} />
      {operaciones === null && !error ? <p>Cargando...</p> : null}
      {operaciones && operaciones.length === 0 ? (
        <section className="bq-tarjeta"><p>Todavía no tienes créditos desembolsados.</p></section>
      ) : null}
      {operaciones && operaciones.length > 1 ? (
        <div className="bq-segmentado" role="tablist">
          {operaciones.map((o) => (
            <button key={o.numeroOperacion} type="button" role="tab" aria-selected={o.numeroOperacion === seleccionada}
              className={`bq-btn bq-btn-sm ${o.numeroOperacion === seleccionada ? 'bq-btn-primario' : 'bq-btn-secundario'}`}
              onClick={() => setSeleccionada(o.numeroOperacion)}>
              {o.numeroOperacion}
            </button>
          ))}
        </div>
      ) : null}
      {operacion ? (
        <section className="bq-tarjeta">
          <h2>Crédito <span className="bq-mono">{operacion.numeroOperacion}</span> <Estado valor={operacion.estadoCartera} /></h2>
          <div className="bq-cifras">
            <div className="bq-cifra"><span className="bq-etiqueta">Monto</span><strong>{formatoDinero(operacion.montoAprobado)}</strong></div>
            <div className="bq-cifra"><span className="bq-etiqueta">Saldo de capital</span><strong>{formatoDinero(operacion.saldoCapital)}</strong></div>
            <div className="bq-cifra"><span className="bq-etiqueta">Plazo</span><strong>{operacion.plazoMeses} meses</strong></div>
            {proxima ? (
              <div className="bq-cifra bq-cifra-destacada">
                <span className="bq-etiqueta">Próxima cuota · {formatoFecha(proxima.fechaVencimiento)}</span>
                <strong>{formatoDinero(proxima.valorPendiente || proxima.valorCuota)}</strong>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
      {operacion ? (
        <section className="bq-tarjeta">
          <h2>Tabla de amortización</h2>
          {cuotas === null ? <p>Cargando...</p> : <TablaAmortizacion cuotas={cuotas} />}
        </section>
      ) : null}
    </main>
  );
}
