import { useNavigate } from 'react-router-dom';
import { cerrarSesion, leerSesion } from './sesion.js';

export default function Cabecera({ aplicacion, alSalir }) {
  const sesion = leerSesion();
  const navegar = useNavigate();

  function salir() {
    alSalir?.();
    cerrarSesion();
    navegar('/login', { replace: true });
  }

  return (
    <header className="bq-cabecera">
      <div className="bq-marca">
        <img className="bq-logo" src="/logo-bq.png" alt="BanQuito" />
        <span className="bq-marca-nombre">BanQuito</span>
        <span className="bq-marca-app">{aplicacion}</span>
      </div>
      <div className="bq-cabecera-usuario">
        <span>
          {sesion?.nombre} · {sesion?.cedula}
        </span>
        <button type="button" className="bq-btn bq-btn-secundario bq-btn-sm" onClick={salir}>
          Cerrar sesión
        </button>
      </div>
    </header>
  );
}
