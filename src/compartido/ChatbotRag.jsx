import { useEffect, useMemo, useState } from 'react';
import { AsistenteFlotante, createApi } from '@banquito/asistente-rag';
import { leerSesion } from './sesion.js';

export default function ChatbotRag() {
  const api = useMemo(() => createApi({ base: '/api/rag' }), []);
  const [listo, establecerListo] = useState(false);

  useEffect(() => {
    let vigente = true;
    const cedula = leerSesion()?.cedula;
    (async () => {
      try {
        const actual = await api.session();
        if (actual.usuario !== cedula) {
          await api.request('/sesiones/identidad', { method: 'POST', body: { cedula } });
          await api.session();
        }
        if (vigente) establecerListo(true);
      } catch (error) {
        console.warn('Asistente virtual no disponible:', error.message);
      }
    })();
    return () => {
      vigente = false;
    };
  }, [api]);

  return listo ? <AsistenteFlotante api={api} /> : null;
}
