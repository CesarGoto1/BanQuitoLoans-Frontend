import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import InicioSesionPagina from './compartido/InicioSesionPagina.jsx';
import RutaProtegida from './compartido/RutaProtegida.jsx';
import LayoutCliente from './compartido/LayoutCliente.jsx';
import LayoutAnalista from './compartido/LayoutAnalista.jsx';
import { leerSesion, rutaInicial } from './compartido/sesion.js';
import { getCustomerSession } from './modulos/originacion/cliente/services/sesionCliente.js';
import UsuariosPagina from './modulos/identidad/UsuariosPagina.jsx';
import SimulacionPage from './modulos/originacion/cliente/pages/SimulacionPage.jsx';
import SolicitudPage from './modulos/originacion/cliente/pages/SolicitudPage.jsx';
import MisSolicitudesPage from './modulos/originacion/cliente/pages/MisSolicitudesPage.jsx';
import SolicitudesPagina from './modulos/originacion/analista/pages/SolicitudesPagina.jsx';
import ConsultaBuroPagina from './modulos/originacion/analista/pages/ConsultaBuroPagina.jsx';
import MisCuentasPagina from './modulos/pasivos/MisCuentasPagina.jsx';
import DesembolsoPagina from './modulos/cartera/DesembolsoPagina.jsx';
import OperacionesPagina from './modulos/cartera/OperacionesPagina.jsx';
import ReporteBuroPagina from './modulos/cartera/ReporteBuroPagina.jsx';
import MisCreditosPagina from './modulos/cartera/MisCreditosPagina.jsx';
import CierreDiaPagina from './modulos/contabilidad/CierreDiaPagina.jsx';
import ProvisionesContablesPagina from './modulos/contabilidad/ProvisionesPagina.jsx';
import SaludCrediticiaPagina from './modulos/salud/SaludCrediticiaPagina.jsx';
import ParametrosPagina from './modulos/parametrizacion/ParametrosPagina.jsx';
import DocumentosRagPagina from './modulos/asistente/DocumentosRagPagina.jsx';
import ConsultasRagPagina from './modulos/asistente/ConsultasRagPagina.jsx';
import DebitoPreventivoPagina from './modulos/recaudacion/pages/DebitoPreventivoPagina.jsx';
import ArchivoRecaudacionPagina from './modulos/recaudacion/pages/ArchivoRecaudacionPagina.jsx';
import {
  ComposicionCarteraPagina,
  EfectividadCobroPagina,
  MorosidadPagina,
  ProvisionesPagina,
  RollRatePagina,
  SaludCarteraPagina,
} from './modulos/reportes/pages/ReportesCarteraPagina.jsx';

const REPORTES = {
  morosidad: MorosidadPagina,
  composicion: ComposicionCarteraPagina,
  provisiones: ProvisionesPagina,
  salud: SaludCarteraPagina,
  'roll-rate': RollRatePagina,
  'efectividad-cobro': EfectividadCobroPagina,
};

function Inicio() {
  const sesion = leerSesion();
  return <Navigate to={sesion ? rutaInicial(sesion) : '/login'} replace />;
}

function Simular() {
  const navegar = useNavigate();
  return <SimulacionPage onRequest={(prestamo) => navegar('/cliente/solicitar', { state: { simulado: prestamo } })} />;
}

function Solicitar() {
  const { state } = useLocation();
  const simulado = state?.simulado ?? null;
  return <SolicitudPage key={simulado ? 'simulado' : 'vacio'} customer={getCustomerSession()} simulatedLoan={simulado} />;
}

function MisSolicitudes() {
  return <MisSolicitudesPage customer={getCustomerSession()} />;
}

function Reporte() {
  const { tipo } = useParams();
  const Pagina = REPORTES[tipo];
  return Pagina ? <Pagina key={tipo} /> : <Navigate to="/analista/reportes/morosidad" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/login" element={<InicioSesionPagina />} />

      <Route
        path="/cliente"
        element={
          <RutaProtegida rol="CLIENTE">
            <LayoutCliente />
          </RutaProtegida>
        }
      >
        <Route index element={<Navigate to="cuentas" replace />} />
        <Route path="simular" element={<Simular />} />
        <Route path="solicitar" element={<Solicitar />} />
        <Route path="solicitudes" element={<MisSolicitudes />} />
        <Route path="cuentas" element={<MisCuentasPagina />} />
        <Route path="creditos" element={<MisCreditosPagina />} />
      </Route>

      <Route
        path="/analista"
        element={
          <RutaProtegida rol="ANALISTA">
            <LayoutAnalista />
          </RutaProtegida>
        }
      >
        <Route index element={<Navigate to="usuarios" replace />} />
        <Route path="usuarios" element={<UsuariosPagina />} />
        <Route path="solicitudes" element={<SolicitudesPagina />} />
        <Route path="consulta-buro" element={<ConsultaBuroPagina />} />
        <Route path="cartera/desembolso" element={<DesembolsoPagina />} />
        <Route path="cartera/operaciones" element={<OperacionesPagina />} />
        <Route path="cartera/reporte-buro" element={<ReporteBuroPagina />} />
        <Route path="salud" element={<SaludCrediticiaPagina />} />
        <Route path="contabilidad/cierre" element={<CierreDiaPagina />} />
        <Route path="contabilidad/provisiones" element={<ProvisionesContablesPagina />} />
        <Route path="parametros" element={<ParametrosPagina />} />
        <Route path="asistente/documentos" element={<DocumentosRagPagina />} />
        <Route path="asistente/consultas" element={<ConsultasRagPagina />} />
        <Route path="recaudacion/debito-preventivo" element={<DebitoPreventivoPagina />} />
        <Route path="recaudacion/archivo" element={<ArchivoRecaudacionPagina />} />
        <Route path="reportes/:tipo" element={<Reporte />} />
      </Route>

      <Route path="*" element={<Inicio />} />
    </Routes>
  );
}
