import { useCallback, useEffect, useState } from 'react';
import { Alerta, Tabla, formatoFecha, llamarApi } from '../../compartido/api.jsx';

export default function ParametrosPagina() {
  const [parametros, setParametros] = useState(null);
  const [vigentes, setVigentes] = useState({});
  const [abierto, setAbierto] = useState(null);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  const cargar = useCallback(async () => {
    try {
      const datos = await llamarApi('/analista/parametros?size=50&sort=codigo');
      const lista = datos.content ?? [];
      setParametros(lista);
      const valores = await Promise.all(lista.map((p) =>
        llamarApi(`/analista/parametros/${encodeURIComponent(p.codigo)}/valores?size=1&sort=fechaVigenciaDesde,desc`)
          .then((v) => [p.codigo, v.content?.[0] ?? null]).catch(() => [p.codigo, null])));
      setVigentes(Object.fromEntries(valores));
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const valorTexto = (p) => {
    const v = vigentes[p.codigo];
    if (!v) return '—';
    return p.tipo === 'FECHA' ? formatoFecha(v.valorFecha) : `${v.valorNumerico} ${p.unidad ?? ''}`;
  };

  return (
    <div className="bq-pagina">
      <div className="bq-titulo-pagina">
        <div>
          <h1>Parámetros del negocio</h1>
          <p className="bq-pequeno bq-texto-2">Cada cambio registra un valor nuevo con su fecha de vigencia y cierra el anterior; el historial se conserva.</p>
        </div>
      </div>
      <Alerta error={error} exito={exito} />
      <section className="bq-tarjeta">
        {parametros === null ? <p>Cargando...</p> : (
          <Tabla
            etiqueta="Parámetros"
            vacio="No hay parámetros cargados. Ejecuta la carga inicial de parámetros."
            columnas={['Código', 'Nombre', 'Valor vigente', 'Vigente desde', '']}
            filas={parametros.map((p) => [
              <span key="c" className="bq-mono">{p.codigo}</span>, p.nombre, valorTexto(p),
              formatoFecha(vigentes[p.codigo]?.fechaVigenciaDesde),
              <button key="b" type="button" className="bq-btn bq-btn-secundario bq-btn-sm"
                onClick={() => setAbierto(abierto === p.codigo ? null : p.codigo)}>
                {abierto === p.codigo ? 'Cerrar' : 'Cambiar'}
              </button>,
            ])}
          />
        )}
      </section>
      {parametros?.filter((p) => p.codigo === abierto).map((p) => (
        <NuevoValor key={p.codigo} parametro={p} alGuardar={async (cuerpo) => {
          setError('');
          setExito('');
          try {
            await llamarApi(`/analista/parametros/${encodeURIComponent(p.codigo)}/valores`, { metodo: 'POST', cuerpo });
            setExito(`Nuevo valor de ${p.codigo} registrado.`);
            setAbierto(null);
            await cargar();
          } catch (e) {
            setError(e.message);
          }
        }} />
      ))}
    </div>
  );
}

function NuevoValor({ parametro, alGuardar }) {
  const [valor, setValor] = useState('');
  const [desde, setDesde] = useState('');
  const esFecha = parametro.tipo === 'FECHA';
  return (
    <form className="bq-tarjeta bq-formulario" onSubmit={(e) => {
      e.preventDefault();
      alGuardar({ valorNumerico: esFecha ? null : Number(valor), valorFecha: esFecha ? valor : null, fechaVigenciaDesde: desde });
    }}>
      <h2>Nuevo valor para {parametro.codigo}: {parametro.nombre}</h2>
      <label className="bq-campo">
        <span className="bq-label">Valor {parametro.unidad ? `(${parametro.unidad})` : ''}</span>
        <input className="bq-input" required type={esFecha ? 'date' : 'text'} inputMode="decimal" value={valor}
          onChange={(e) => setValor(esFecha ? e.target.value : e.target.value.replace(/[^\d.]/g, ''))} />
        {parametro.minimo != null || parametro.maximo != null ? (
          <span className="bq-ayuda">Rango permitido: {parametro.minimo ?? '—'} a {parametro.maximo ?? '—'}</span>
        ) : null}
      </label>
      <label className="bq-campo">
        <span className="bq-label">Vigente desde</span>
        <input className="bq-input" required type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
      </label>
      <button className="bq-btn bq-btn-primario" type="submit">Guardar</button>
    </form>
  );
}
