import { leerSesion } from './sesion.js';

// Abre (o reutiliza) la sesión del Asistente RAG con la cédula del usuario del portal.
// El RAG valida la cédula contra Identidad y Acceso y asigna el rol (CLIENTE o ANALISTA).
export async function abrirSesionRag(api) {
  const cedula = leerSesion()?.cedula;
  const actual = await api.session();
  if (actual.usuario !== cedula) {
    await api.request('/sesiones/identidad', { method: 'POST', body: { cedula } });
    return api.session();
  }
  return actual;
}
