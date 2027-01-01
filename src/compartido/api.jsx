import { useEffect, useState } from 'react';
import { leerSesion } from './sesion.js';

export async function llamarApi(ruta, opciones = {}) {
  const sesion = leerSesion();
  const cabeceras = {
    'X-Identificacion': sesion?.cedula ?? '',
    'X-Rol': sesion?.rol ?? '',
    ...(opciones.cuerpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
  };
  let respuesta;
  try {
    respuesta = await fetch(`/api${ruta}`, {
      method: opciones.metodo ?? 'GET',
      headers: cabeceras,
      body: opciones.cuerpo !== undefined ? JSON.stringify(opciones.cuerpo) : undefined,
      cache: 'no-store',
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. Intenta nuevamente.');
  }
  const texto = await respuesta.text();
  let cuerpo = texto;
  if (texto && (respuesta.headers.get('content-type') ?? '').includes('json')) {
    cuerpo = JSON.parse(texto);
  }
  if (!respuesta.ok) {
    throw new Error(cuerpo?.detail || cuerpo?.title || 'No se pudo completar la operación. Intenta nuevamente.');
  }
  return cuerpo;
}

const dinero = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' });
export const formatoDinero = (valor) => (valor == null ? '—' : dinero.format(valor));
export const formatoFecha = (iso) => {
  if (!iso) return '—';
  const [a, m, d] = String(iso).slice(0, 10).split('-');
  return d ? `${d}/${m}/${a}` : iso;
};
const ETIQUETAS = {
  FRANCES: 'Francés', ALEMAN: 'Alemán', AL_DIA: 'Al día', POR_VENCER: 'Por vencer', EN_MORA: 'En mora', EN_LITIGIO: 'En litigio',
  ABONO_EXTRAORDINARIO: 'Abono extraordinario', ABONO_MANUAL: 'Pago en ventanilla', DEBITO_PREVENTIVO: 'Débito automático',
  CANCELACION_ANTICIPADA: 'Cancelación anticipada', RECAUDACION: 'Recaudación', REFINANCIAMIENTO: 'Refinanciamiento',
  PAGO_PARCIAL: 'Pago parcial', SIN_FONDOS: 'Sin fondos', EN_PROCESO: 'En proceso', DISMINUIR_CUOTA: 'Disminuir la cuota',
  DISMINUIR_PLAZO: 'Disminuir el plazo', EDUCACION: 'Educación', BIENES_DURADEROS: 'Bienes duraderos', VIAJE: 'Viaje',
};
export const formatoTexto = (valor) => {
  if (!valor) return '—';
  if (ETIQUETAS[valor]) return ETIQUETAS[valor];
  if (/^MORA_\d+$/.test(valor)) return `Mora tramo ${valor.slice(5)}`;
  return valor.charAt(0) + valor.slice(1).toLowerCase().replaceAll('_', ' ');
};

export function textoResultado(texto) {
  if (!texto) return '—';
  return texto
    .split(';')
    .map((p) => p.trim())
    .filter((p) => p && !/asientos registrados/i.test(p) && !/débitos = créditos/i.test(p))
    .join('; ')
    .replace(/USD\s*(-?\d+(?:\.\d+)?)/g, (_, n) => formatoDinero(Number(n)))
    .replace(/\b([A-Z][A-Z_]{3,})\b/g, (c) => formatoTexto(c).toLowerCase())
    .replace(/(\d+) op\./g, '$1 operaciones')
    .replace(/^Cartera:\s*/, 'Cartera por estado: ')
    .replace(/(\d{4})-(\d{2})-(\d{2})/g, '$3/$2/$1');
}

export function useOperaciones(actualizacion) {
  const [mapa, setMapa] = useState({});
  useEffect(() => {
    llamarApi('/analista/operaciones?size=1000')
      .then((d) => setMapa(Object.fromEntries((d.content ?? []).filter((o) => o.idOperacion != null).map((o) => [o.idOperacion, o]))))
      .catch(() => setMapa({}));
  }, [actualizacion]);
  return mapa;
}

export function Operacion({ id, mapa }) {
  const o = mapa[id];
  if (!o) return <span className="bq-texto-2">Operación {id}</span>;
  return <span><span className="bq-mono">{o.numeroOperacion}</span><br /><span className="bq-pequeno bq-texto-2">Cliente {o.cedulaCliente}</span></span>;
}
export const hoyIso = () => new Date().toISOString().slice(0, 10);

const CLASES_ESTADO = {
  POR_VENCER: 'bq-estado-exito', AL_DIA: 'bq-estado-exito', PAGADA: 'bq-estado-exito', COMPLETADO: 'bq-estado-exito',
  REGULARIZADO: 'bq-estado-exito', FINALIZADO: 'bq-estado-exito', APLICADA: 'bq-estado-exito', CONFIRMADO: 'bq-estado-exito', EXITOSA: 'bq-estado-exito',
  VENCIDA: 'bq-estado-aviso', PAGO_PARCIAL: 'bq-estado-aviso', EN_MORA: 'bq-estado-aviso', EN_PROCESO: 'bq-estado-info',
  PROPUESTO: 'bq-estado-aviso', PENDIENTE: 'bq-estado-info',
  EN_LITIGIO: 'bq-estado-peligro', CASTIGADA: 'bq-estado-peligro', CASTIGADO: 'bq-estado-peligro', FALLIDO: 'bq-estado-peligro',
  ERROR: 'bq-estado-peligro', FALLIDA: 'bq-estado-peligro', CANCELADA: 'bq-estado-neutro',
};
export function Estado({ valor }) {
  return <span className={`bq-estado ${CLASES_ESTADO[valor] ?? 'bq-estado-neutro'}`}>{formatoTexto(valor)}</span>;
}

export function Tabla({ columnas, filas, vacio = 'No hay registros.', etiqueta }) {
  if (!filas || filas.length === 0) return <p className="bq-pequeno bq-texto-2">{vacio}</p>;
  return (
    <div className="bq-tabla-contenedor">
      <table className="bq-tabla" aria-label={etiqueta}>
        <thead>
          <tr>{columnas.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
        </thead>
        <tbody>
          {filas.map((fila, i) => (
            <tr key={i}>{fila.map((v, j) => <td key={j}>{v}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Alerta({ error, exito }) {
  if (error) return <p className="bq-alerta bq-alerta-peligro" role="alert">{error}</p>;
  if (exito) return <p className="bq-alerta bq-alerta-exito" role="status">{exito}</p>;
  return null;
}
