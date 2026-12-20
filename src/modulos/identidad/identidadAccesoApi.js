import { leerSesion } from '@/compartido/sesion.js';

async function llamar(ruta, opciones = {}) {
  const sesion = leerSesion();
  const cabeceras = { 'Content-Type': 'application/json', ...opciones.headers };
  if (sesion) {
    cabeceras['X-Identificacion'] = sesion.cedula;
    cabeceras['X-Rol'] = sesion.rol;
  }
  let respuesta;
  try {
    respuesta = await fetch(ruta, { ...opciones, headers: cabeceras });
  } catch {
    throw new Error('No se pudo conectar con el servicio de Identidad y Acceso.');
  }
  if (!respuesta.ok) {
    const problema = await respuesta.json().catch(() => null);
    throw new Error(problema?.detail ?? 'No se pudo completar la operación.');
  }
  return respuesta.json();
}

export function iniciarSesion(cedula) {
  return llamar('/api/sesiones', { method: 'POST', body: JSON.stringify({ cedula }) });
}

export function listarRoles() {
  return llamar('/api/analista/roles');
}

export function listarUsuarios({ rol, pagina, tamano }) {
  const parametros = new URLSearchParams({ page: pagina, size: tamano });
  if (rol) {
    parametros.set('rol', rol);
  }
  return llamar(`/api/analista/usuarios?${parametros}`);
}

export function registrarUsuario(usuario) {
  return llamar('/api/analista/usuarios', { method: 'POST', body: JSON.stringify(usuario) });
}

export function actualizarUsuario(cedula, usuario) {
  return llamar(`/api/analista/usuarios/${cedula}`, { method: 'PUT', body: JSON.stringify(usuario) });
}
