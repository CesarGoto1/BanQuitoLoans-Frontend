import { useCallback, useEffect, useState } from 'react';
import { Alerta, Tabla, formatoDinero, formatoFecha, llamarApi, formatoTexto } from '../../compartido/api.jsx';

export default function DesembolsoPagina() {
  const [aprobadas, setAprobadas] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [enCurso, setEnCurso] = useState(null);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    try {
      const datos = await llamarApi('/analista/solicitudes?estado=APROBADA&size=50');
      setAprobadas(datos.content ?? []);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function desembolsar(idSolicitud) {
    setEnCurso(idSolicitud);
    setError('');
    setResultado(null);
    try {
      setResultado(await llamarApi('/analista/desembolsos', { metodo: 'POST', cuerpo: { idSolicitud } }));
      await cargar();
    } catch (e) {
      setError(e.message);
    } finally {
      setEnCurso(null);
    }
  }

  return (
    <div className="bq-pagina">
      <div className="bq-titulo-pagina">
        <div>
          <h1>Desembolso</h1>
          <p className="bq-pequeno bq-texto-2">
            Solicitudes aprobadas listas para desembolsar. Se crea la operación con su tabla de amortización y el monto neto se acredita en la cuenta del cliente.
          </p>
        </div>
      </div>
      <Alerta error={error} />
      {resultado ? (
        <section className="bq-tarjeta">
          <h2>Operación {resultado.numeroOperacion} {resultado.repetido ? '(ya estaba desembolsada)' : 'desembolsada'}</h2>
          <div className="bq-datos">
            <div className="bq-dato"><span>Cliente</span><span>{resultado.cedulaCliente}</span></div>
            <div className="bq-dato"><span>Cuenta acreditada</span><span>{resultado.cuentaDestino}</span></div>
            <div className="bq-dato"><span>Monto aprobado</span><span>{formatoDinero(resultado.montoAprobado)}</span></div>
            <div className="bq-dato"><span>Contribución SOLCA</span><span>{formatoDinero(resultado.contribucionSolca)}</span></div>
            <div className="bq-dato"><span>Monto neto acreditado</span><span>{formatoDinero(resultado.montoNeto)}</span></div>
            <div className="bq-dato"><span>Fecha</span><span>{formatoFecha(resultado.fechaDesembolso)}</span></div>
            <div className="bq-dato"><span>Instrucción</span><span>{resultado.estadoInstruccion}</span></div>
          </div>
        </section>
      ) : null}
      <section className="bq-tarjeta">
        <h2>Solicitudes aprobadas</h2>
        {aprobadas === null ? <p>Cargando...</p> : (
          <Tabla
            etiqueta="Solicitudes aprobadas"
            vacio="No hay solicitudes aprobadas pendientes de desembolso."
            columnas={['N.º de solicitud', 'Cliente', 'Monto', 'Plazo', 'Sistema', 'Fecha', '']}
            filas={aprobadas.map((s) => [
              s.idSolicitud,
              <span key="c">{s.nombreCliente}<br /><span className="bq-pequeno bq-texto-2">{s.cedulaCliente}</span></span>,
              formatoDinero(s.montoSolicitado),
              `${s.plazoMeses} meses`,
              formatoTexto(s.sistemaAmortizacion),
              formatoFecha(s.fechaSolicitud),
              <button key="b" type="button" className="bq-btn bq-btn-primario bq-btn-sm" disabled={enCurso !== null}
                onClick={() => desembolsar(s.idSolicitud)}>
                {enCurso === s.idSolicitud ? 'Desembolsando...' : 'Desembolsar'}
              </button>,
            ])}
          />
        )}
      </section>
    </div>
  );
}
