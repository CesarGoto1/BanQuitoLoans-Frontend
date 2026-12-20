import { leerSesion } from '@/compartido/sesion.js';

async function llamar(ruta) {
  const sesion = leerSesion();
  let respuesta;
  try {
    respuesta = await fetch(`/api${ruta}`, {
      headers: { 'X-Identificacion': sesion?.cedula ?? '', 'X-Rol': sesion?.rol ?? '' },
      cache: 'no-store',
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. Intenta nuevamente.');
  }
  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    throw new Error(cuerpo?.detail ?? 'No se pudo consultar tus cuentas. Intenta nuevamente.');
  }
  return cuerpo;
}

export function listarMisCuentas() {
  return llamar('/cliente/cuentas');
}

export function listarMovimientos(numeroCuenta, pagina = 0) {
  return llamar(`/cliente/cuentas/${encodeURIComponent(numeroCuenta)}/movimientos?page=${pagina}&sort=fechaHoraMovimiento,desc`);
}
