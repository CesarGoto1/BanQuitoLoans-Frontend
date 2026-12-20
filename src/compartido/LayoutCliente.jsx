import { NavLink, Outlet } from 'react-router-dom';
import Cabecera from './Cabecera.jsx';
import ChatbotRag from './ChatbotRag.jsx';

const OPCIONES = [
  { ruta: '/cliente/cuentas', etiqueta: 'Mis cuentas' },
  { ruta: '/cliente/creditos', etiqueta: 'Mis créditos' },
  { ruta: '/cliente/simular', etiqueta: 'Simular crédito' },
  { ruta: '/cliente/solicitar', etiqueta: 'Solicitar crédito' },
  { ruta: '/cliente/solicitudes', etiqueta: 'Mis solicitudes' },
];

export default function LayoutCliente() {
  return (
    <>
      <Cabecera aplicacion="Banca Web" />
      <nav className="bq-menu">
        {OPCIONES.map((opcion) => (
          <NavLink key={opcion.ruta} to={opcion.ruta} className="bq-menu-item">
            {opcion.etiqueta}
          </NavLink>
        ))}
      </nav>
      <Outlet />
      <ChatbotRag />
    </>
  );
}
