import { useEffect, useState } from 'react';
import { Estado, formatoDinero, formatoTexto, llamarApi } from '@/compartido/api.jsx';

const nombreEntidad = (valor) => {
  if (!valor) return '—';
  if (!valor.includes('_')) return valor;
  return valor.split('_').map((p) => p.charAt(0) + p.slice(1).toLowerCase()).join(' ');
};

const fechaHora = (valor) => (valor
  ? new Date(valor).toLocaleString('es-EC', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
  : '—');

function Cifra({ nombre, valor }) {
  return <div className="bq-cifra"><span>{nombre}</span><strong>{valor}</strong></div>;
}

export default function InformeBuro({ solicitud }) {
  const { idSolicitud } = solicitud;
  const [informe, setInforme] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    setError('');
    llamarApi(`/v1/evaluaciones-riesgo/informe-buro?idSolicitud=${encodeURIComponent(idSolicitud)}`)
      .then((datos) => { if (vigente) setInforme(datos); })
      .catch((fallo) => {
        if (!vigente) return;
        setInforme(null);
        setError(fallo.message);
      })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [idSolicitud, solicitud]);

  return (
    <section className="bq-tarjeta" aria-labelledby="titulo-informe-buro" aria-busy={cargando}>
      <h2 id="titulo-informe-buro">Informe de Buró de Crédito</h2>
      {informe ? <ContenidoInforme informe={informe} />
        : cargando ? <p className="bq-texto-2">Cargando informe…</p>
          : (
            <>
              {solicitud.scoreBuro != null && <Cifra nombre="Score crediticio" valor={solicitud.scoreBuro} />}
              <p className="bq-alerta bq-alerta-aviso" role="status">{error}</p>
            </>
          )}
    </section>
  );
}

export function ContenidoInforme({ informe }) {
  const { score, scoreMinimo, resumen, obligaciones } = informe;
  if (informe.estado !== 'EXITOSA') {
    return (
      <div className="bq-alerta bq-alerta-aviso" role="status">
        <strong>El Buró no respondió</strong>
        <p>Último intento: {fechaHora(informe.fechaConsulta)} · Autorización {informe.numeroAutorizacion ?? '—'}</p>
      </div>
    );
  }
  const cumple = score != null && score >= scoreMinimo;
  return (
    <>
      <p className="bq-pequeno bq-texto-2">
        Consultado el {fechaHora(informe.fechaConsulta)} · Consulta <span className="bq-mono">{informe.idConsulta ?? '—'}</span> · Autorización <span className="bq-mono">{informe.numeroAutorizacion ?? '—'}</span>
      </p>
      <div className="bq-encabezado-tarjeta">
        <div>
          <span className="bq-etiqueta-seccion">Score crediticio</span>
          <p className="bq-monto-grande">{score ?? 'Sin historial'}</p>
        </div>
        <div className="bq-acciones">
          {score == null
            ? <span className="bq-estado bq-estado-info">Requiere revisión del analista</span>
            : <span className={`bq-estado ${cumple ? 'bq-estado-exito' : 'bq-estado-peligro'}`}>
              {cumple ? 'Cumple' : 'No cumple'} el mínimo de {scoreMinimo}
            </span>}
          {resumen?.obligacionesCastigadas > 0
            && <span className="bq-estado bq-estado-peligro">Con obligaciones castigadas</span>}
        </div>
      </div>
      {resumen ? (
        <div className="bq-cifras">
          <Cifra nombre="Deuda total" valor={formatoDinero(resumen.deudaTotal)} />
          <Cifra nombre="Vigentes" valor={resumen.obligacionesVigentes} />
          <Cifra nombre="Vencidas" valor={resumen.obligacionesVencidas} />
          <Cifra nombre="Castigadas" valor={resumen.obligacionesCastigadas} />
          <Cifra nombre="Monto castigado" valor={formatoDinero(resumen.montoTotalCastigado)} />
        </div>
      ) : <p className="bq-pequeno bq-texto-2">Esta consulta no tiene el detalle de obligaciones.</p>}
      {obligaciones.length > 0 ? (
        <div className="bq-tabla-contenedor">
          <table className="bq-tabla" aria-label="Obligaciones reportadas al Buró">
            <thead>
              <tr>
                <th scope="col">Entidad</th>
                <th scope="col">Operación</th>
                <th scope="col">Tipo</th>
                <th scope="col">Estado</th>
                <th scope="col" className="bq-num">Saldo</th>
                <th scope="col" className="bq-num">Días de mora</th>
                <th scope="col" className="bq-num">Castigado</th>
              </tr>
            </thead>
            <tbody>
              {obligaciones.map((o, i) => (
                <tr key={i}>
                  <td>{nombreEntidad(o.entidad)}</td>
                  <td className="bq-mono">{o.numeroOperacion ?? '—'}</td>
                  <td>{formatoTexto(o.tipo)}</td>
                  <td>{o.estado === 'VIGENTE'
                    ? <span className="bq-estado bq-estado-exito">Vigente</span>
                    : <Estado valor={o.estado} />}</td>
                  <td className="bq-num">{formatoDinero(o.saldoPendiente)}</td>
                  <td className="bq-num">{o.diasMora ?? '—'}</td>
                  <td className="bq-num">{formatoDinero(o.montoCastigado)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : resumen && <p className="bq-pequeno bq-texto-2">El cliente no registra obligaciones.</p>}
    </>
  );
}
