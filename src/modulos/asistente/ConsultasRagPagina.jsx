import { useEffect, useMemo, useState } from 'react';
import { BitacoraConsultas, createApi } from '@banquito/asistente-rag';
import { Alerta } from '../../compartido/api.jsx';
import { abrirSesionRag } from '../../compartido/sesionRag.js';

// Bitácora de las preguntas hechas al Asistente Virtual y de los documentos citados.
export default function ConsultasRagPagina() {
  const api = useMemo(() => createApi({ base: '/api/rag' }), []);
  const [sesion, establecerSesion] = useState(null);
  const [error, establecerError] = useState('');

  useEffect(() => {
    let vigente = true;
    abrirSesionRag(api)
      .then((s) => {
        if (!vigente) return;
        if (s.rol !== 'ANALISTA') establecerError('Solo un analista puede ver las consultas del asistente.');
        else establecerSesion(s);
      })
      .catch(() => {
        if (vigente) establecerError('El asistente virtual no está disponible en este momento. Intenta de nuevo en unos minutos.');
      });
    return () => {
      vigente = false;
    };
  }, [api]);

  return (
    <main className="bq-pagina">
      {error && (
        <div className="bq-titulo-pagina">
          <div>
            <h1>Consultas del asistente</h1>
          </div>
        </div>
      )}
      <Alerta error={error} />
      {sesion && <BitacoraConsultas key={`consultas:${sesion.usuario}`} api={api} />}
    </main>
  );
}
