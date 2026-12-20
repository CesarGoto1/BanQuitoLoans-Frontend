import { useEffect, useState } from 'react';
import { listarMisCuentas, listarMovimientos } from './cuentasApi.js';
import { formatearDinero, formatearFechaHora, Paginacion } from '../recaudacion/formato.jsx';
import { formatoFecha } from '../../compartido/api.jsx';

const TIPOS_CUENTA = { AHORROS: 'Ahorros', CORRIENTE: 'Corriente' };

function texto(valor) {
  return valor ? valor.charAt(0) + valor.slice(1).toLowerCase().replaceAll('_', ' ') : '—';
}

export default function MisCuentasPagina() {
  const [cuentas, establecerCuentas] = useState(null);
  const [seleccionada, establecerSeleccionada] = useState(null);
  const [movimientos, establecerMovimientos] = useState(null);
  const [pagina, establecerPagina] = useState(0);
  const [error, establecerError] = useState('');

  useEffect(() => {
    listarMisCuentas()
      .then((lista) => {
        establecerCuentas(lista);
        if (lista.length > 0) establecerSeleccionada(lista[0].numeroCuenta);
      })
      .catch((e) => establecerError(e.message));
  }, []);

  useEffect(() => {
    if (!seleccionada) return;
    let vigente = true;
    establecerMovimientos(null);
    listarMovimientos(seleccionada, pagina)
      .then((datos) => vigente && establecerMovimientos(datos))
      .catch((e) => vigente && establecerError(e.message));
    return () => {
      vigente = false;
    };
  }, [seleccionada, pagina]);

  function elegir(numeroCuenta) {
    establecerPagina(0);
    establecerSeleccionada(numeroCuenta);
  }

  return (
    <main className="bq-pagina">
      <div className="bq-titulo-pagina">
        <div>
          <h1>Mis cuentas</h1>
          <p className="bq-pequeno bq-texto-2">Saldo de tus cuentas BanQuito y sus últimos movimientos.</p>
        </div>
      </div>

      {error ? (
        <div className="bq-alerta bq-alerta-peligro" role="alert">
          <strong>No se pudo cargar la información</strong>
          <span>{error}</span>
        </div>
      ) : null}

      {!cuentas && !error ? <p className="bq-texto-2">Cargando tus cuentas…</p> : null}

      {cuentas && cuentas.length === 0 ? (
        <div className="bq-alerta bq-alerta-info" role="status">
          <strong>No tienes cuentas activas</strong>
          <span>Acércate a una agencia BanQuito para abrir tu cuenta.</span>
        </div>
      ) : null}

      {cuentas && cuentas.length > 0 ? (
        <div className="bq-rejilla">
          {cuentas.map((cuenta) => (
            <button
              key={cuenta.numeroCuenta}
              type="button"
              className="bq-tarjeta"
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                font: 'inherit',
                outline: cuenta.numeroCuenta === seleccionada ? '2px solid var(--bq-primario)' : 'none',
              }}
              aria-pressed={cuenta.numeroCuenta === seleccionada}
              onClick={() => elegir(cuenta.numeroCuenta)}
            >
              <span className="bq-pequeno bq-texto-2">Cuenta de {TIPOS_CUENTA[cuenta.tipoCuenta] ?? texto(cuenta.tipoCuenta)}</span>
              <strong className="bq-mono">{cuenta.numeroCuenta}</strong>
              <span style={{ fontSize: 'var(--bq-t-xl)', fontWeight: 700 }}>{formatearDinero(cuenta.saldoCuenta)}</span>
              <span className="bq-pequeno bq-texto-2">
                {texto(cuenta.estadoCuenta)} · abierta el {cuenta.fechaApertura}
              </span>
            </button>
          ))}
        </div>
      ) : null}

      {seleccionada ? (
        <div className="bq-tarjeta">
          <h2>Movimientos de {seleccionada}</h2>
          {!movimientos ? <p className="bq-texto-2">Cargando movimientos…</p> : null}
          {movimientos && movimientos.content.length === 0 ? <p className="bq-texto-2">Esta cuenta aún no tiene movimientos.</p> : null}
          {movimientos && movimientos.content.length > 0 ? (
            <div className="bq-tabla-contenedor">
              <table className="bq-tabla">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Concepto</th>
                    <th>Tipo</th>
                    <th className="bq-num">Monto</th>
                    <th className="bq-num">Saldo</th>
                    <th>Referencia</th>
                  </tr>
                </thead>
                <tbody>
                  {movimientos.content.map((m) => (
                    <tr key={m.idMovimiento}>
                      <td title={m.fechaHoraMovimiento ? `Registrado el ${formatearFechaHora(m.fechaHoraMovimiento)}` : undefined}>{formatoFecha(m.fechaMovimiento)}</td>
                      <td>{texto(m.conceptoMovimiento)}</td>
                      <td>{texto(m.tipoMovimiento)}</td>
                      <td className="bq-num">{formatearDinero(m.montoMovimiento)}</td>
                      <td className="bq-num">{formatearDinero(m.saldoPosterior)}</td>
                      <td>{m.referencia ?? m.numeroOperacion ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          <Paginacion pagina={movimientos?.page} onPagina={establecerPagina} />
        </div>
      ) : null}
    </main>
  );
}
