import { useCallback, useEffect, useState } from 'react';
import { Alerta, Estado, Tabla, formatoDinero, formatoFecha, formatoTexto, llamarApi } from '../../compartido/api.jsx';
import TablaAmortizacion from './TablaAmortizacion.jsx';

const ESTADOS = ['', 'POR_VENCER', 'VENCIDA', 'EN_LITIGIO', 'CASTIGADA', 'CANCELADA'];

export default function OperacionesPagina() {
  const [filtro, setFiltro] = useState({ cedula: '', estado: '' });
  const [operaciones, setOperaciones] = useState(null);
  const [seleccionada, setSeleccionada] = useState(null);
  const [error, setError] = useState('');

  const buscar = useCallback(async () => {
    setError('');
    try {
      const parametros = new URLSearchParams({ size: '50', sort: 'numeroOperacion' });
      if (filtro.cedula) parametros.set('cedula', filtro.cedula);
      if (filtro.estado) parametros.set('estado', filtro.estado);
      const datos = await llamarApi(`/analista/operaciones?${parametros}`);
      setOperaciones(datos.content ?? []);
    } catch (e) {
      setError(e.message);
    }
  }, [filtro]);

  useEffect(() => {
    buscar();
  }, []);

  return (
    <div className="bq-pagina">
      <div className="bq-titulo-pagina">
        <div>
          <h1>Operaciones de crédito</h1>
          <p className="bq-pequeno bq-texto-2">Cartera desembolsada: tabla de amortización, pagos, abonos a capital y cancelación anticipada.</p>
        </div>
      </div>
      <form className="bq-tarjeta bq-filtros" onSubmit={(e) => { e.preventDefault(); buscar(); }}>
        <label className="bq-campo">
          <span className="bq-label">Cédula del cliente</span>
          <input className="bq-input" value={filtro.cedula} maxLength={10} inputMode="numeric"
            onChange={(e) => setFiltro({ ...filtro, cedula: e.target.value.replace(/\D/g, '') })} />
        </label>
        <label className="bq-campo">
          <span className="bq-label">Estado</span>
          <select className="bq-select" value={filtro.estado} onChange={(e) => setFiltro({ ...filtro, estado: e.target.value })}>
            {ESTADOS.map((e) => <option key={e} value={e}>{e ? formatoTexto(e) : 'Todos'}</option>)}
          </select>
        </label>
        <div className="bq-acciones"><button className="bq-btn bq-btn-primario" type="submit">Buscar</button></div>
      </form>
      <Alerta error={error} />
      <section className="bq-tarjeta">
        {operaciones === null ? <p>Cargando...</p> : (
          <Tabla
            etiqueta="Operaciones"
            vacio="No hay operaciones con esos filtros."
            columnas={['Operación', 'Cliente', 'Monto', 'Saldo capital', 'Plazo', 'Días mora', 'Estado', '']}
            filas={operaciones.map((o) => [
              <span key="n" className="bq-mono">{o.numeroOperacion}</span>,
              o.cedulaCliente,
              formatoDinero(o.montoAprobado),
              formatoDinero(o.saldoCapital),
              `${o.plazoMeses} meses · ${formatoTexto(o.sistemaAmortizacion)}`,
              o.diasMora,
              <Estado key="e" valor={o.estadoCartera} />,
              <button key="b" type="button" className="bq-btn bq-btn-secundario bq-btn-sm"
                onClick={() => setSeleccionada(seleccionada === o.numeroOperacion ? null : o.numeroOperacion)}>
                {seleccionada === o.numeroOperacion ? 'Cerrar' : 'Ver'}
              </button>,
            ])}
          />
        )}
      </section>
      {seleccionada ? <DetalleOperacion key={seleccionada} numero={seleccionada} alCambiar={buscar} /> : null}
    </div>
  );
}

function DetalleOperacion({ numero, alCambiar }) {
  const [operacion, setOperacion] = useState(null);
  const [cuotas, setCuotas] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [version, setVersion] = useState(0);

  const cargar = useCallback(async () => {
    try {
      const ruta = `/analista/operaciones/${encodeURIComponent(numero)}`;
      const [op, cs, ps] = await Promise.all([llamarApi(ruta), llamarApi(`${ruta}/cuotas`), llamarApi(`${ruta}/pagos?size=50`)]);
      setOperacion(op);
      setCuotas(cs);
      setPagos(ps.content ?? []);
    } catch (e) {
      setError(e.message);
    }
  }, [numero]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function tras(accion, mensaje) {
    setError('');
    setExito('');
    try {
      await accion();
      setExito(mensaje);
      setVersion((v) => v + 1);
      await cargar();
      alCambiar();
    } catch (e) {
      setError(e.message);
    }
  }

  if (!operacion) return <section className="bq-tarjeta"><Alerta error={error} />{error ? null : <p>Cargando operación...</p>}</section>;
  const vigente = operacion.estadoCartera !== 'CANCELADA';
  return (
    <>
      <section className="bq-tarjeta">
        <h2>Operación <span className="bq-mono">{operacion.numeroOperacion}</span> <Estado valor={operacion.estadoCartera} /></h2>
        <div className="bq-cifras">
          <div className="bq-cifra"><span className="bq-etiqueta">Monto aprobado</span><strong>{formatoDinero(operacion.montoAprobado)}</strong></div>
          <div className="bq-cifra"><span className="bq-etiqueta">Saldo de capital</span><strong>{formatoDinero(operacion.saldoCapital)}</strong></div>
          <div className="bq-cifra"><span className="bq-etiqueta">TEA</span><strong>{(operacion.teaAsignada * 100).toFixed(2)} %</strong></div>
          <div className="bq-cifra"><span className="bq-etiqueta">Desembolso</span><strong>{formatoFecha(operacion.fechaDesembolso)}</strong></div>
          <div className="bq-cifra"><span className="bq-etiqueta">Cuenta</span><strong className="bq-mono">{operacion.cuentaDestino}</strong></div>
        </div>
        <Alerta error={error} exito={exito} />
      </section>
      {vigente ? (
        <div className="bq-rejilla">
          <Abono key={`a${version}`} numero={numero} alHacer={(p) => tras(p, 'Abono registrado: la tabla se recalculó.')} />
          <Cancelacion key={`c${version}`} numero={numero} alHacer={(p) => tras(p, 'Operación cancelada anticipadamente.')} />
        </div>
      ) : null}
      <section className="bq-tarjeta">
        <h2>Tabla de amortización</h2>
        <TablaAmortizacion cuotas={cuotas} />
      </section>
      <section className="bq-tarjeta">
        <h2>Pagos recibidos</h2>
        <Tabla
          etiqueta="Pagos"
          vacio="Todavía no hay pagos."
          columnas={['Fecha', 'Origen', 'Recibido', 'Aplicado', 'Excedente']}
          filas={pagos.map((p) => [formatoFecha(p.fechaPago), formatoTexto(p.origenPago),
            formatoDinero(p.montoRecibido), formatoDinero(p.montoAplicado), formatoDinero(p.excedenteDevuelto)])}
        />
      </section>
    </>
  );
}

function Abono({ numero, alHacer }) {
  const [monto, setMonto] = useState('');
  const [modalidad, setModalidad] = useState('DISMINUIR_CUOTA');
  return (
    <form className="bq-tarjeta bq-formulario" onSubmit={(e) => {
      e.preventDefault();
      alHacer(() => llamarApi(`/analista/operaciones/${encodeURIComponent(numero)}/abonos`, {
        metodo: 'POST', cuerpo: { claveIdempotencia: crypto.randomUUID(), monto: Number(monto), modalidad },
      }));
    }}>
      <h2>Abono extraordinario</h2>
      <label className="bq-campo">
        <span className="bq-label">Monto a capital (USD)</span>
        <input className="bq-input bq-monto" required inputMode="decimal" value={monto}
          onChange={(e) => setMonto(e.target.value.replace(/[^\d.]/g, ''))} />
      </label>
      <label className="bq-campo">
        <span className="bq-label">Recalcular para</span>
        <select className="bq-select" value={modalidad} onChange={(e) => setModalidad(e.target.value)}>
          <option value="DISMINUIR_CUOTA">Disminuir la cuota</option>
          <option value="DISMINUIR_PLAZO">Disminuir el plazo</option>
        </select>
      </label>
      <button className="bq-btn bq-btn-primario" type="submit" disabled={!monto}>Registrar abono</button>
    </form>
  );
}

function Cancelacion({ numero, alHacer }) {
  const [liquidacion, setLiquidacion] = useState(null);
  const [error, setError] = useState('');
  const ruta = `/analista/operaciones/${encodeURIComponent(numero)}/cancelacion`;
  const consultar = useCallback(async () => {
    setError('');
    try {
      setLiquidacion(await llamarApi(ruta));
    } catch (e) {
      setError(e.message);
    }
  }, [ruta]);

  useEffect(() => {
    consultar();
  }, [consultar]);
  return (
    <section className="bq-tarjeta bq-formulario">
      <h2>Cancelación anticipada</h2>
      <p className="bq-pequeno bq-texto-2">Liquida capital, interés devengado a la fecha de negocio, seguro y mora pendientes.</p>
      <Alerta error={error} />
      {liquidacion ? (
        <div className="bq-datos">
          <div className="bq-dato"><span>Capital insoluto</span><span>{formatoDinero(liquidacion.capitalInsoluto)}</span></div>
          <div className="bq-dato"><span>Interés devengado</span><span>{formatoDinero(liquidacion.interesDevengado)}</span></div>
          <div className="bq-dato"><span>Interés vencido</span><span>{formatoDinero(liquidacion.interesVencido)}</span></div>
          <div className="bq-dato"><span>Seguro vencido</span><span>{formatoDinero(liquidacion.seguroVencido)}</span></div>
          <div className="bq-dato"><span>Mora</span><span>{formatoDinero(liquidacion.moraVencida)}</span></div>
          <div className="bq-dato"><span><strong>Total a pagar</strong></span><span>{formatoDinero(liquidacion.valorCancelacion)}</span></div>
        </div>
      ) : null}
      <div className="bq-acciones">
        <button className="bq-btn bq-btn-secundario" type="button" onClick={consultar}>Recalcular</button>
        {liquidacion ? (
          <button className="bq-btn bq-btn-peligro" type="button" onClick={() => alHacer(() => llamarApi(ruta, {
            metodo: 'POST', cuerpo: { claveIdempotencia: crypto.randomUUID(), valorCancelacion: liquidacion.valorCancelacion },
          }))}>
            Cancelar operación
          </button>
        ) : null}
      </div>
    </section>
  );
}
