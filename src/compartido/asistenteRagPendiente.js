const noDisponible = () => Promise.reject(new Error('El asistente virtual aún no está integrado.'));

export function createApi() {
  return { session: noDisponible, request: noDisponible };
}

export function AsistenteFlotante() {
  return null;
}

export function GestionDocumental() {
  return null;
}
