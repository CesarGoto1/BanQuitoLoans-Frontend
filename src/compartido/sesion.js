const CLAVE_SESION = 'bq-sesion';

export function guardarSesion(sesion) {
  sessionStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
}

export function leerSesion() {
  const sesion = sessionStorage.getItem(CLAVE_SESION);
  return sesion ? JSON.parse(sesion) : null;
}

export function cerrarSesion() {
  sessionStorage.removeItem(CLAVE_SESION);
}

export function rutaInicial(sesion) {
  return sesion?.rol === 'ANALISTA' ? '/analista' : '/cliente';
}
