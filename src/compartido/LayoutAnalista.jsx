import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import Cabecera from './Cabecera.jsx';

const GRUPOS = [
  { titulo: 'Identidad y Acceso', opciones: [{ ruta: '/analista/usuarios', etiqueta: 'Usuarios' }] },
  {
    titulo: 'Originación',
    opciones: [
      { ruta: '/analista/solicitudes', etiqueta: 'Solicitudes de crédito' },
      { ruta: '/analista/consulta-buro', etiqueta: 'Consulta de Buró' },
    ],
  },
  {
    titulo: 'Gestión de Cartera',
    opciones: [
      { ruta: '/analista/cartera/desembolso', etiqueta: 'Desembolso' },
      { ruta: '/analista/cartera/operaciones', etiqueta: 'Operaciones y abonos' },
    ],
  },
  { titulo: 'Salud Crediticia', opciones: [{ ruta: '/analista/salud', etiqueta: 'Expedientes y soluciones' }] },
  {
    titulo: 'Recaudación',
    opciones: [
      { ruta: '/analista/recaudacion/debito-preventivo', etiqueta: 'Débito preventivo' },
      { ruta: '/analista/recaudacion/archivo', etiqueta: 'Archivo de recaudación' },
    ],
  },
  {
    titulo: 'Reportes',
    opciones: [
      { ruta: '/analista/reportes/morosidad', etiqueta: 'Morosidad' },
      { ruta: '/analista/reportes/composicion', etiqueta: 'Composición de cartera' },
      { ruta: '/analista/reportes/provisiones', etiqueta: 'Provisiones' },
      { ruta: '/analista/reportes/salud', etiqueta: 'Salud de cartera' },
      { ruta: '/analista/reportes/roll-rate', etiqueta: 'Roll-Rate' },
      { ruta: '/analista/reportes/efectividad-cobro', etiqueta: 'Efectividad del cobro' },
      { ruta: '/analista/cartera/reporte-buro', etiqueta: 'Superintendencia de Bancos' },
    ],
  },
  {
    titulo: 'Contabilidad y EOD',
    opciones: [
      { ruta: '/analista/contabilidad/cierre', etiqueta: 'Cierre de día' },
      { ruta: '/analista/contabilidad/provisiones', etiqueta: 'Provisiones' },
    ],
  },
  { titulo: 'Parametrización', opciones: [{ ruta: '/analista/parametros', etiqueta: 'Parámetros' }] },
  { titulo: 'Asistente virtual', opciones: [
    { ruta: '/analista/asistente/documentos', etiqueta: 'Documentos' },
    { ruta: '/analista/asistente/consultas', etiqueta: 'Consultas realizadas' },
  ] },
];

function Grupo({ grupo }) {
  const [abierto, establecerAbierto] = useState(true);
  return (
    <div className="bq-menu-grupo">
      <button
        type="button"
        className="bq-menu-grupo-titulo"
        aria-expanded={abierto}
        onClick={() => establecerAbierto(!abierto)}
      >
        {grupo.titulo}
        <span className="bq-menu-grupo-flecha" aria-hidden="true">▾</span>
      </button>
      <div className="bq-menu-grupo-items" data-abierto={abierto}>
        {grupo.opciones.map((opcion) => (
          <NavLink key={opcion.ruta} to={opcion.ruta} className="bq-menu-lateral-item">
            {opcion.etiqueta}
          </NavLink>
        ))}
      </div>
    </div>
  );
}

export default function LayoutAnalista() {
  return (
    <>
      <Cabecera aplicacion="Portal del analista" />
      <div className="bq-portal">
        <nav className="bq-menu-lateral" aria-label="Módulos">
          {GRUPOS.map((grupo) => (
            <Grupo key={grupo.titulo} grupo={grupo} />
          ))}
        </nav>
        <main className="bq-portal-contenido">
          <Outlet />
        </main>
      </div>
    </>
  );
}
