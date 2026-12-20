import { cerrarSesion, leerSesion } from '@/compartido/sesion.js'

export function saveAnalystSession() {}

export function getAnalystSession() {
  const sesion = leerSesion()
  return sesion?.rol === 'ANALISTA' ? sesion : null
}

export function clearAnalystSession() {
  cerrarSesion()
}
