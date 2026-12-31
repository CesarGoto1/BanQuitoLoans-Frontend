import { useState } from 'react';
import { Alerta, formatoDinero, llamarApi } from '@/compartido/api.jsx';
import { ContenidoInforme } from '../components/InformeBuro.jsx';

const RUTA = '/v1/evaluaciones-riesgo/consultas-buro';
const fechaHora = (valor) => new Date(valor).toLocaleString('es-EC', {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
});
const conScore = (consulta) => consulta.estado === 'EXITOSA' && consulta.score != null;

function Variacion({ historial }) {
  const [actual, ...resto] = historial;
  const anterior = resto.find(conScore);
  if (!conScore(actual) || !anterior) return null;
  const diferencia = actual.score - anterior.score;
  const clase = diferencia < 0 ? 'bq-estado-peligro' : diferencia > 0 ? 'bq-estado-exito' : 'bq-estado-neutro';
  return (
    <div className="bq-encabezado-tarjeta">
      <span className="bq-texto-2">Consulta anterior ({fechaHora(anterior.fechaConsulta)}): <strong>{anterior.score}</strong></span>
      <span className={`bq-estado ${clase}`}>
        {diferencia === 0 ? 'Sin cambios' : `${diferencia > 0 ? 'Subió' : 'Bajó'} ${Math.abs(diferencia)} puntos`}
      </span>
    </div>
  );
}

export default function ConsultaBuroPagina() {
  const [cedula, setCedula] = useState('');
  const [autorizado, setAutorizado] = useState(false);
  const [cliente, setCliente] = useState(null);
  const [informe, setInforme] = useState(null);
  const [historial, setHistorial] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');

  function cambiarCedula(valor) {
    setCedula(valor.replace(/\D/g, '').slice(0, 10));
    setAutorizado(false);
    setCliente(null);
    setInforme(null);
    setHistorial(null);
    setError('');
  }

  async function ejecutar(accion) {
    setOcupado(true);
    setError('');
    try {
      await accion();
      const [lista, datos] = await Promise.all([
        llamarApi(`${RUTA}?cedula=${cedula}`),
        llamarApi(`/v1/pasivos/clientes/${cedula}`).catch(() => null),
      ]);
      setHistorial(lista);
      setCliente(datos ? `${datos.nombresCliente} ${datos.apellidosCliente}` : null);
    } catch (e) {
      setError(e.message);
    } finally {
      setOcupado(false);
    }
  }

  const consultar = (evento) => {
    evento.preventDefault();
    setInforme(null);
    ejecutar(async () => {
      setInforme(await llamarApi(RUTA, { metodo: 'POST', cuerpo: { cedula, autorizacionCliente: autorizado } }));
      setAutorizado(false);
    });
  };
  const verHistorial = () => { setInforme(null); ejecutar(async () => {}); };
  const completa = cedula.length === 10;

  return (
    <div className="bq-pagina">
      <div className="bq-titulo-pagina">
        <div>
          <h1>Consulta de Buró</h1>
          <p className="bq-pequeno bq-texto-2">Historial crediticio de un cliente en todas las entidades.</p>
        </div>
      </div>

      <form className="bq-tarjeta bq-formulario" onSubmit={consultar}>
        <label className="bq-campo"><span className="bq-label">Cédula del cliente</span>
          <input className="bq-input" inputMode="numeric" autoComplete="off" required value={cedula} disabled={ocupado}
            onChange={(e) => cambiarCedula(e.target.value)} /></label>
        <label>
          <input type="checkbox" checked={autorizado} disabled={ocupado} onChange={(e) => setAutorizado(e.target.checked)} />
          {' '}El cliente autorizó la consulta de su información crediticia
        </label>
        <div className="bq-acciones">
          <button type="button" className="bq-btn bq-btn-secundario" disabled={ocupado || !completa} onClick={verHistorial}>Ver consultas anteriores</button>
          <button className="bq-btn bq-btn-primario" disabled={ocupado || !completa || !autorizado}>{ocupado ? 'Consultando…' : 'Consultar Buró'}</button>
        </div>
      </form>

      <Alerta error={error} />

      {informe && (
        <section className="bq-tarjeta" aria-label="Informe de Buró">
          <div>
            <h2>{cliente ?? 'Informe de Buró de Crédito'}</h2>
            <p className="bq-pequeno bq-texto-2">Cédula <span className="bq-mono">{informe.identificacion}</span></p>
          </div>
          <ContenidoInforme informe={informe} />
          {historial && <Variacion historial={historial} />}
        </section>
      )}

      {historial && (
        <section className="bq-tarjeta">
          <div>
            <h2>Consultas realizadas por el banco</h2>
            {!informe && cliente && <p className="bq-pequeno bq-texto-2">{cliente}</p>}
          </div>
          {historial.length === 0 ? <p className="bq-pequeno bq-texto-2">No hay consultas anteriores de este cliente.</p> : (
            <div className="bq-tabla-contenedor">
              <table className="bq-tabla" aria-label="Consultas realizadas por el banco">
                <thead>
                  <tr>
                    <th scope="col">Fecha</th>
                    <th scope="col">Origen</th>
                    <th scope="col">Autorización</th>
                    <th scope="col" className="bq-num">Score</th>
                    <th scope="col" className="bq-num">Deuda total</th>
                  </tr>
                </thead>
                <tbody>
                  {historial.map((c, i) => (
                    <tr key={i}>
                      <td>{fechaHora(c.fechaConsulta)}</td>
                      <td>{c.idSolicitud ? `Solicitud #${c.idSolicitud}` : `Analista ${c.usuario ?? ''}`}</td>
                      <td className="bq-mono">{c.numeroAutorizacion ?? '—'}</td>
                      <td className="bq-num">{c.estado !== 'EXITOSA' ? 'Sin respuesta' : c.score ?? 'Sin historial'}</td>
                      <td className="bq-num">{formatoDinero(c.resumen?.deudaTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
