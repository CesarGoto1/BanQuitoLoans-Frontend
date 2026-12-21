import { useEffect, useMemo, useState } from 'react';
import { GestionDocumental, createApi } from '@banquito/asistente-rag';
import { Alerta } from '../../compartido/api.jsx';
import { abrirSesionRag } from '../../compartido/sesionRag.js';

// Gestión de los documentos que el Asistente Virtual usa para responder a los clientes.
// Reutiliza la pantalla de gestión documental del propio Asistente RAG.
export default function DocumentosRagPagina() {
  const api = useMemo(() => createApi({ base: '/api/rag' }), []);
  const [sesion, establecerSesion] = useState(null);
  const [error, establecerError] = useState('');

  useEffect(() => {
    let vigente = true;
    abrirSesionRag(api)
      .then((s) => {
        if (!vigente) return;
        if (s.rol !== 'ANALISTA') establecerError('Solo un analista puede gestionar los documentos del asistente.');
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
            <h1>Documentos del asistente</h1>
          </div>
        </div>
      )}
      <Alerta error={error} />
      {sesion && <GestionDocumental key={`documentos:${sesion.usuario}`} api={api} />}
    </main>
  );
}
