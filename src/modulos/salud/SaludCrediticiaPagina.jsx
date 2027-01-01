import { useCallback, useEffect, useState } from 'react';
import { Alerta, Estado, Operacion, Tabla, formatoDinero, formatoFecha, formatoTexto, llamarApi, useOperaciones } from '../../compartido/api.jsx';

export default function SaludCrediticiaPagina() {
  const [estado, setEstado] = useState('');
  const [expedientes, setExpedientes] = useState(null);
  const [castigos, setCastigos] = useState([]);
  const [soluciones, setSoluciones] = useState({ refinanciamientos: [], reestructuraciones: [] });
  const [abierto, setAbierto] = useState(null);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const operaciones = useOperaciones(soluciones.refinanciamientos.length);

  const cargar = useCallback(async () => {
    try {
      const filtro = estado ? `&estado=${estado}` : '';
      const [e, c, rf, re] = await Promise.all([
        llamarApi(`/analista/salud/expedientes?size=20${filtro}`),
        llamarApi('/analista/salud/castigos?estado=PROPUESTO&size=20'),
        llamarApi('/analista/salud/refinanciamientos'),
        llamarApi('/analista/salud/reestructuraciones'),
      ]);
      setExpedientes(e.content ?? []);
      setCastigos(c.content ?? []);
      setSoluciones({ refinanciamientos: rf, reestructuraciones: re });
    } catch (err) {
      setError(err.message);
    }
  }, [estado]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function accion(promesa, mensaje) {
    setError('');
    setExito('');
    try {
      const r = await promesa();
      setExito(typeof mensaje === 'function' ? mensaje(r) : mensaje);
      setAbierto(null);
      await cargar();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="bq-pagina">
      <div className="bq-titulo-pagina">
        <div>
          <h1>Salud crediticia</h1>
          <p className="bq-pequeno bq-texto-2">Operaciones que entraron en mora: tramo, castigo al día 181 y soluciones para evitarlo.</p>
        </div>
        <label className="bq-campo">
          <span className="bq-label">Estado</span>
          <select className="bq-select" value={estado} onChange={(e) => setEstado(e.target.value)}>
            <option value="">Todos</option>
            {['EN_MORA', 'EN_LITIGIO', 'REGULARIZADO', 'CASTIGADO', 'AL_DIA'].map((v) => <option key={v} value={v}>{formatoTexto(v)}</option>)}
          </select>
        </label>
      </div>
      <Alerta error={error} exito={exito} />
      <section className="bq-tarjeta">
        <h2>Expedientes</h2>
        {expedientes === null ? <p>Cargando...</p> : (
          <Tabla
            etiqueta="Expedientes de salud"
            vacio="No hay expedientes: se crean cuando el cierre de día clasifica una operación con días de mora."
            columnas={['Operación', 'Días de mora', 'Tramo', 'Estado', 'Última evaluación', '']}
            filas={expedientes.map((x) => [
              <Operacion key="o" id={x.idOperacion} mapa={operaciones} />, x.diasMora, formatoTexto(x.tramoCodigo), <Estado key="e" valor={x.estado} />, formatoFecha(x.ultimaEvaluacion),
              x.estado === 'CASTIGADO' ? '' : (
                <button key="b" type="button" className="bq-btn bq-btn-secundario bq-btn-sm"
                  onClick={() => setAbierto(abierto === x.idOperacion ? null : x.idOperacion)}>
                  {abierto === x.idOperacion ? 'Cerrar' : 'Soluciones'}
                </button>
              ),
            ])}
          />
        )}
      </section>
      {abierto ? <Soluciones key={abierto} idOperacion={abierto} accion={accion} /> : null}
      <section className="bq-tarjeta">
        <h2>Castigos propuestos</h2>
        <Tabla
          etiqueta="Castigos"
          vacio="No hay castigos pendientes de confirmar."
          columnas={['Operación', 'Fecha', 'Días de mora', 'Saldo a castigar', 'Provisión exigida', '']}
          filas={castigos.map((c) => [
            <Operacion key="o" id={c.idOperacion} mapa={operaciones} />, formatoFecha(c.fechaNegocio), c.diasMora, formatoDinero(c.saldoCastigado), formatoDinero(c.provisionExigida),
            <button key="b" type="button" className="bq-btn bq-btn-peligro bq-btn-sm"
              onClick={() => accion(() => llamarApi(`/analista/salud/castigos/${c.idCasoCastigo}/confirmar`, { metodo: 'POST' }), 'Castigo confirmado.')}>
              Confirmar castigo
            </button>,
          ])}
        />
      </section>
      <section className="bq-tarjeta">
        <h2>Soluciones aplicadas</h2>
        <Tabla
          etiqueta="Refinanciamientos"
          vacio="Sin refinanciamientos."
          columnas={['Operación original', 'Operación nueva', 'Deuda en mora', 'Pago inicial', 'Plazo', 'Estado']}
          filas={soluciones.refinanciamientos.map((r) => [
            <Operacion key="o" id={r.idOperacionOriginal} mapa={operaciones} />, <Operacion key="n" id={r.idOperacionNueva} mapa={operaciones} />,
            formatoDinero(r.deudaMora), formatoDinero(r.pagoInicial),
            operaciones[r.idOperacionNueva] ? `${operaciones[r.idOperacionNueva].plazoMeses} meses` : '—', <Estado key="e" valor={r.estado} />])}
        />
        <Tabla
          etiqueta="Reestructuraciones"
          vacio="Sin reestructuraciones."
          columnas={['Operación', 'Plazo anterior', 'Plazo nuevo', 'Gracia', 'Motivo', 'Estado']}
          filas={soluciones.reestructuraciones.map((r) => [<Operacion key="o" id={r.idOperacion} mapa={operaciones} />, `${r.plazoAnterior} meses`, `${r.plazoNuevo} meses`,
            `${r.graciaParcialMeses} meses`, <span key="m" style={{ whiteSpace: 'normal' }}>{r.motivo}</span>, <Estado key="e" valor={r.estado} />])}
        />
      </section>
    </div>
  );
}

function Soluciones({ idOperacion, accion }) {
  const [simulacion, setSimulacion] = useState(null);
  const [error, setError] = useState('');
  const [refi, setRefi] = useState({ pagoInicial: '', plazoMeses: '12' });
  const [rees, setRees] = useState({ plazoRestante: '12', graciaParcialMeses: '0', motivo: '' });
  const [fecha, setFecha] = useState(null);
  const base = `/analista/salud/operaciones/${idOperacion}`;

  useEffect(() => {
    llamarApi('/fecha-negocio')
      .then(({ fechaNegocio }) => {
        setFecha(fechaNegocio);
        return llamarApi(`${base}/refinanciamiento?fecha=${fechaNegocio}`);
      })
      .then((s) => {
        setSimulacion(s);
        setRefi((r) => ({ ...r, pagoInicial: String(s.pagoInicialMinimo) }));
      })
      .catch((e) => setError(e.message));
  }, [base]);

  return (
    <div className="bq-rejilla">
      <form className="bq-tarjeta bq-formulario" onSubmit={(e) => {
        e.preventDefault();
        accion(() => llamarApi(`${base}/refinanciamiento?fecha=${fecha}`, { metodo: 'POST', cuerpo: { pagoInicial: Number(refi.pagoInicial), plazoMeses: Number(refi.plazoMeses) } }),
          (r) => `Refinanciada: la operación ${r.numeroOperacionOriginal} se canceló y se creó ${r.numeroOperacionNueva} por ${formatoDinero(r.montoRefinanciado)}.`);
      }}>
        <h2>Refinanciamiento</h2>
        <p className="bq-pequeno bq-texto-2">Cancela la operación con un pago inicial de al menos el 10 % de la deuda en mora y crea un crédito nuevo por el resto.</p>
        <Alerta error={error} />
        {simulacion ? (
          <div className="bq-datos">
            <div className="bq-dato"><span>Operación</span><span className="bq-mono">{simulacion.numeroOperacion}</span></div>
            <div className="bq-dato"><span>Días de mora</span><span>{simulacion.diasMora}</span></div>
            <div className="bq-dato"><span>Deuda en mora</span><span>{formatoDinero(simulacion.deudaMora)}</span></div>
            <div className="bq-dato"><span>Pago inicial mínimo</span><span>{formatoDinero(simulacion.pagoInicialMinimo)}</span></div>
          </div>
        ) : null}
        <label className="bq-campo">
          <span className="bq-label">Pago inicial (USD)</span>
          <input className="bq-input bq-monto" required inputMode="decimal" value={refi.pagoInicial}
            onChange={(e) => setRefi({ ...refi, pagoInicial: e.target.value.replace(/[^\d.]/g, '') })} />
        </label>
        <label className="bq-campo">
          <span className="bq-label">Plazo del nuevo crédito (meses)</span>
          <input className="bq-input bq-num" required type="number" min="6" max="60" value={refi.plazoMeses}
            onChange={(e) => setRefi({ ...refi, plazoMeses: e.target.value })} />
        </label>
        <button className="bq-btn bq-btn-primario" type="submit" disabled={!simulacion || Number(simulacion.deudaMora) <= 0}>Refinanciar</button>
      </form>
      <form className="bq-tarjeta bq-formulario" onSubmit={(e) => {
        e.preventDefault();
        accion(() => llamarApi(`${base}/reestructuracion?fecha=${fecha}`, { metodo: 'POST', cuerpo: {
          plazoRestante: Number(rees.plazoRestante), graciaParcialMeses: Number(rees.graciaParcialMeses), motivo: rees.motivo,
        } }), (r) => `Reestructurada: ${r.numeroOperacion} pasó de ${r.plazoAnterior} a ${r.plazoNuevo} meses.`);
      }}>
        <h2>Reestructuración</h2>
        <p className="bq-pequeno bq-texto-2">Rehace las cuotas pendientes con un plazo nuevo y hasta 3 meses de gracia parcial (solo interés y seguro).</p>
        <label className="bq-campo">
          <span className="bq-label">Cuotas nuevas (sin contar la gracia)</span>
          <input className="bq-input bq-num" required type="number" min="1" max="60" value={rees.plazoRestante}
            onChange={(e) => setRees({ ...rees, plazoRestante: e.target.value })} />
        </label>
        <label className="bq-campo">
          <span className="bq-label">Meses de gracia parcial</span>
          <select className="bq-select" value={rees.graciaParcialMeses} onChange={(e) => setRees({ ...rees, graciaParcialMeses: e.target.value })}>
            {[0, 1, 2, 3].map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </label>
        <label className="bq-campo">
          <span className="bq-label">Motivo</span>
          <textarea className="bq-textarea" required maxLength={4000} value={rees.motivo} onChange={(e) => setRees({ ...rees, motivo: e.target.value })} />
        </label>
        <button className="bq-btn bq-btn-primario" type="submit" disabled={!fecha}>Reestructurar</button>
      </form>
    </div>
  );
}
