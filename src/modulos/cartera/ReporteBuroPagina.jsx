import { Fragment, useCallback, useEffect, useState } from 'react';
import { Alerta, formatoDinero, formatoFecha, llamarApi } from '@/compartido/api.jsx';

const RUTA = '/analista/reportes-buro';
const ESPERA_ACTUALIZACION = 2000;

const ESTADOS = {
  NO_ENVIADA: ['No enviado', 'bq-estado-peligro'],
  RECIBIDA: ['Recibido', 'bq-estado-info'],
  EN_PROCESO: ['En proceso', 'bq-estado-info'],
  PROCESADA: ['Procesado', 'bq-estado-exito'],
  PROCESADA_CON_ERRORES: ['Procesado con errores', 'bq-estado-aviso'],
  FALLIDA: ['Fallido', 'bq-estado-peligro'],
};

const enCurso = (envio) => envio.estado === 'RECIBIDA' || envio.estado === 'EN_PROCESO';
const nombreMes = (periodo) => {
  const [anio, mes] = periodo.includes('-') ? periodo.split('-') : [periodo.slice(0, 4), periodo.slice(4)];
  return new Date(Number(anio), Number(mes) - 1, 1).toLocaleDateString('es-EC', { month: 'long', year: 'numeric' });
};
const fechaHora = (valor) => new Date(valor).toLocaleString('es-EC', {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
});

function mesAnterior(fechaNegocio) {
  const [anio, mes] = fechaNegocio.split('-').map(Number);
  return mes === 1 ? `${anio - 1}-12` : `${anio}-${String(mes - 1).padStart(2, '0')}`;
}

function Cifra({ nombre, valor }) {
  return <div className="bq-cifra"><span>{nombre}</span><strong>{valor}</strong></div>;
}

export default function ReporteBuroPagina() {
  const [periodo, setPeriodo] = useState('');
  const [reporte, setReporte] = useState(null);
  const [envios, setEnvios] = useState([]);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  const cargarEnvios = useCallback(async () => {
    const pagina = await llamarApi(`${RUTA}/envios?size=10`);
    setEnvios(pagina.content ?? []);
  }, []);

  useEffect(() => {
    llamarApi('/fecha-negocio').then((f) => setPeriodo((actual) => actual || mesAnterior(f.fechaNegocio))).catch((e) => setError(e.message));
    cargarEnvios().catch((e) => setError(e.message));
  }, [cargarEnvios]);

  useEffect(() => {
    const pendientes = envios.filter(enCurso);
    if (pendientes.length === 0) return undefined;
    const espera = setTimeout(() => {
      Promise.all(pendientes.map((e) => llamarApi(`${RUTA}/envios/${e.idEnvio}/actualizacion`, { metodo: 'POST' })))
        .then((nuevos) => setEnvios((actuales) => actuales.map((e) => nuevos.find((n) => n.idEnvio === e.idEnvio) ?? e)))
        .catch((e) => setError(e.message));
    }, ESPERA_ACTUALIZACION);
    return () => clearTimeout(espera);
  }, [envios]);

  async function ejecutar(accion) {
    setOcupado(true);
    setError('');
    setExito('');
    try {
      await accion();
    } catch (e) {
      setError(e.message);
    } finally {
      setOcupado(false);
    }
  }

  const generar = (evento) => {
    evento.preventDefault();
    setReporte(null);
    ejecutar(async () => setReporte({ ...await llamarApi(`${RUTA}/${periodo}`), mes: periodo }));
  };

  const descargar = () => ejecutar(async () => {
    const contenido = await llamarApi(`${RUTA}/${reporte.mes}/archivo`);
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(new Blob([contenido], { type: 'text/plain;charset=utf-8' }));
    enlace.download = reporte.nombreArchivo;
    enlace.click();
    URL.revokeObjectURL(enlace.href);
  });

  const enviar = () => ejecutar(async () => {
    const envio = await llamarApi(`${RUTA}/${reporte.mes}/envios`, { metodo: 'POST' });
    await cargarEnvios();
    if (envio.estado === 'NO_ENVIADA') throw new Error(envio.mensaje);
    setExito(`El reporte de ${nombreMes(reporte.mes)} fue enviado.`);
  });

  return (
    <div className="bq-pagina">
      <div className="bq-titulo-pagina">
        <div>
          <h1>Reporte a la Superintendencia de Bancos</h1>
          <p className="bq-pequeno bq-texto-2">Obligaciones de los clientes al cierre de cada mes, para el Buró de Crédito.</p>
        </div>
      </div>

      <form className="bq-tarjeta bq-filtros" onSubmit={generar}>
        <label className="bq-campo"><span className="bq-label">Mes del reporte</span>
          <input className="bq-input" type="month" required value={periodo} disabled={ocupado}
            onChange={(e) => { setPeriodo(e.target.value); setReporte(null); setExito(''); }} /></label>
        <div className="bq-acciones">
          <button className="bq-btn bq-btn-primario" disabled={ocupado || !periodo}>Generar reporte</button>
        </div>
      </form>

      <Alerta error={error} exito={exito} />

      {reporte && (
        <section className="bq-tarjeta" aria-label="Resumen del reporte">
          <div>
            <h2>Reporte de {nombreMes(reporte.mes)}</h2>
            <p className="bq-pequeno bq-texto-2">
              Corte al {formatoFecha(reporte.fechaCorte)} · <span className="bq-mono">{reporte.nombreArchivo}</span>
            </p>
          </div>
          <div className="bq-cifras">
            <Cifra nombre="Operaciones" valor={reporte.registros} />
            <Cifra nombre="Vigentes" valor={reporte.vigentes} />
            <Cifra nombre="Vencidas" valor={reporte.vencidas} />
            <Cifra nombre="Castigadas" valor={reporte.castigadas} />
            <Cifra nombre="Canceladas en el mes" valor={reporte.canceladas} />
            <Cifra nombre="Saldo pendiente" valor={formatoDinero(reporte.saldoPendiente)} />
          </div>
          <div className="bq-acciones">
            <button type="button" className="bq-btn bq-btn-secundario" disabled={ocupado} onClick={descargar}>Descargar archivo</button>
            <button type="button" className="bq-btn bq-btn-primario" disabled={ocupado} onClick={enviar}>Enviar reporte</button>
          </div>
        </section>
      )}

      <section className="bq-tarjeta">
        <h2>Envíos realizados</h2>
        {envios.length === 0 ? <p className="bq-pequeno bq-texto-2">Todavía no se ha enviado ningún reporte.</p> : (
          <div className="bq-tabla-contenedor">
            <table className="bq-tabla" aria-label="Envíos realizados">
              <thead>
                <tr>
                  <th scope="col">Enviado</th>
                  <th scope="col">Mes</th>
                  <th scope="col">Estado</th>
                  <th scope="col" className="bq-num">Registros</th>
                  <th scope="col" className="bq-num">Aceptados</th>
                  <th scope="col" className="bq-num">Rechazados</th>
                </tr>
              </thead>
              <tbody>
                {envios.map((e) => (
                  <Fragment key={e.idEnvio}>
                  <tr>
                    <td>{fechaHora(e.enviadoEn)}</td>
                    <td>{nombreMes(e.periodo)}</td>
                    <td><span className={`bq-estado ${ESTADOS[e.estado][1]}`}>{ESTADOS[e.estado][0]}</span></td>
                    <td className="bq-num">{e.registros}</td>
                    <td className="bq-num">{e.aceptados ?? '—'}</td>
                    <td className="bq-num">{e.rechazados ?? '—'}</td>
                  </tr>
                  {(e.mensaje || e.detalleRechazados.length > 0) && (
                    <tr>
                      <td colSpan={6} className="bq-texto-largo bq-pequeno bq-texto-2">
                        {e.mensaje}
                        {e.detalleRechazados.map((r) => <div key={r.linea}>Línea {r.linea}: {r.motivo}</div>)}
                      </td>
                    </tr>
                  )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
