import { Navigate } from 'react-router-dom';
import { leerSesion, rutaInicial } from './sesion.js';

export default function RutaProtegida({ rol, children }) {
  const sesion = leerSesion();
  if (!sesion) {
    return <Navigate to="/login" replace />;
  }
  const esAnalista = sesion.rol === 'ANALISTA';
  if ((rol === 'ANALISTA') !== esAnalista) {
    return <Navigate to={rutaInicial(sesion)} replace />;
  }
  return children;
}
