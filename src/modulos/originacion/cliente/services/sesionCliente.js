import { cerrarSesion, leerSesion } from '@/compartido/sesion.js'

export function saveCustomerSession() {}

export function getCustomerSession() {
  const sesion = leerSesion()
  if (!sesion || sesion.rol === 'ANALISTA') {
    return null
  }
  return { cedulaCliente: sesion.cedula, nombresCliente: sesion.nombre, apellidosCliente: '' }
}

export function clearCustomerSession() {
  cerrarSesion()
}
