import { useCallback, useEffect, useState } from 'react';
import { leerSesion } from '@/compartido/sesion.js';
import { actualizarUsuario, listarRoles, listarUsuarios, registrarUsuario } from './identidadAccesoApi.js';

const TAMANO_PAGINA = 10;
const FILTROS = [
  { valor: '', etiqueta: 'Todos' },
  { valor: 'CLIENTE', etiqueta: 'Clientes' },
  { valor: 'ANALISTA', etiqueta: 'Analistas' },
];
const FORMULARIO_VACIO = { cedula: '', nombre: '', rol: 'CLIENTE', activo: true };

export default function UsuariosPagina() {
  const sesion = leerSesion();
  const [roles, establecerRoles] = useState([]);
  const [usuarios, establecerUsuarios] = useState([]);
  const [filtroRol, establecerFiltroRol] = useState('');
  const [pagina, establecerPagina] = useState(0);
  const [totalPaginas, establecerTotalPaginas] = useState(0);
  const [formulario, establecerFormulario] = useState(FORMULARIO_VACIO);
  const [cedulaEnEdicion, establecerCedulaEnEdicion] = useState(null);
  const [error, establecerError] = useState('');
  const [mensaje, establecerMensaje] = useState('');
  const [guardando, establecerGuardando] = useState(false);

  const cargarUsuarios = useCallback(async () => {
    try {
      const respuesta = await listarUsuarios({ rol: filtroRol, pagina, tamano: TAMANO_PAGINA });
      establecerUsuarios(respuesta.content);
      establecerTotalPaginas(respuesta.page.totalPages);
    } catch (excepcion) {
      establecerError(excepcion.message);
    }
  }, [filtroRol, pagina]);

  useEffect(() => {
    cargarUsuarios();
  }, [cargarUsuarios]);

  useEffect(() => {
    listarRoles().then(establecerRoles).catch((excepcion) => establecerError(excepcion.message));
  }, []);

  function cambiarFiltro(valor) {
    establecerFiltroRol(valor);
    establecerPagina(0);
  }

  function cambiarCampo(evento) {
    const { name, value, type, checked } = evento.target;
    const valor = type === 'checkbox' ? checked : name === 'cedula' ? value.replace(/\D/g, '') : value;
    establecerFormulario((anterior) => ({ ...anterior, [name]: valor }));
  }

  function editar(usuario) {
    establecerCedulaEnEdicion(usuario.cedula);
    establecerFormulario({ cedula: usuario.cedula, nombre: usuario.nombre, rol: usuario.rol, activo: usuario.activo });
    establecerError('');
    establecerMensaje('');
  }

  function limpiarFormulario() {
    establecerCedulaEnEdicion(null);
    establecerFormulario(FORMULARIO_VACIO);
  }

  async function guardar(evento) {
    evento.preventDefault();
    establecerError('');
    establecerMensaje('');
    establecerGuardando(true);
    try {
      if (cedulaEnEdicion) {
        await actualizarUsuario(cedulaEnEdicion, {
          nombre: formulario.nombre,
          rol: formulario.rol,
          activo: formulario.activo,
        });
        establecerMensaje(`Se actualizó el usuario ${cedulaEnEdicion}.`);
      } else {
        await registrarUsuario({ cedula: formulario.cedula, nombre: formulario.nombre, rol: formulario.rol });
        establecerMensaje(`Se registró el usuario ${formulario.cedula}.`);
      }
      limpiarFormulario();
      await cargarUsuarios();
    } catch (excepcion) {
      establecerError(excepcion.message);
    } finally {
      establecerGuardando(false);
    }
  }


  const formularioCompleto = formulario.nombre.trim() !== '' && (cedulaEnEdicion || formulario.cedula.length === 10);

  return (
    <>
      <main className="bq-pagina">
        <div className="bq-titulo-pagina">
          <div>
            <h1>Usuarios</h1>
            <p>Registra usuarios, cambia su rol o desactiva su acceso.</p>
          </div>
        </div>
        {error && (
          <div className="bq-alerta bq-alerta-peligro" role="alert">
            <span>{error}</span>
          </div>
        )}
        {mensaje && (
          <div className="bq-alerta bq-alerta-exito" role="status">
            <span>{mensaje}</span>
          </div>
        )}
        <div className="bq-fila">
          <form className="bq-tarjeta bq-formulario bq-lateral" onSubmit={guardar}>
            <div className="bq-titulo-tarjeta">
              <h2>{cedulaEnEdicion ? 'Editar usuario' : 'Registrar usuario'}</h2>
            </div>
            <div className="bq-campo">
              <label className="bq-label" htmlFor="cedula">
                Cédula <span className="bq-obligatorio">*</span>
              </label>
              <input
                id="cedula"
                name="cedula"
                className="bq-input"
                inputMode="numeric"
                maxLength={10}
                value={formulario.cedula}
                onChange={cambiarCampo}
                disabled={cedulaEnEdicion !== null}
              />
              <span className="bq-ayuda">10 dígitos, sin guiones</span>
            </div>
            <div className="bq-campo">
              <label className="bq-label" htmlFor="nombre">
                Nombre completo <span className="bq-obligatorio">*</span>
              </label>
              <input
                id="nombre"
                name="nombre"
                className="bq-input"
                maxLength={100}
                value={formulario.nombre}
                onChange={cambiarCampo}
              />
            </div>
            <div className="bq-campo">
              <label className="bq-label" htmlFor="rol">
                Rol <span className="bq-obligatorio">*</span>
              </label>
              <select id="rol" name="rol" className="bq-select" value={formulario.rol} onChange={cambiarCampo}>
                {roles.map((rol) => (
                  <option key={rol.codigo} value={rol.codigo}>
                    {rol.nombre}
                  </option>
                ))}
              </select>
            </div>
            {cedulaEnEdicion && (
              <div className="bq-campo">
                <label className="bq-label" htmlFor="activo">
                  <input id="activo" name="activo" type="checkbox" checked={formulario.activo} onChange={cambiarCampo} /> Usuario activo
                </label>
              </div>
            )}
            <div className="bq-acciones">
              {cedulaEnEdicion && (
                <button type="button" className="bq-btn bq-btn-texto" onClick={limpiarFormulario}>
                  Cancelar
                </button>
              )}
              <button type="submit" className="bq-btn bq-btn-primario" disabled={guardando || !formularioCompleto}>
                {guardando ? 'Guardando...' : cedulaEnEdicion ? 'Guardar cambios' : 'Registrar'}
              </button>
            </div>
          </form>
          <div>
            <div className="bq-encabezado-tarjeta">
              <div className="bq-segmentado">
                {FILTROS.map((filtro) => (
                  <button
                    key={filtro.etiqueta}
                    type="button"
                    aria-pressed={filtroRol === filtro.valor}
                    onClick={() => cambiarFiltro(filtro.valor)}
                  >
                    {filtro.etiqueta}
                  </button>
                ))}
              </div>
            </div>
            <div className="bq-tabla-contenedor">
              <table className="bq-tabla">
                <thead>
                  <tr>
                    <th>Cédula</th>
                    <th>Nombre</th>
                    <th>Rol</th>
                    <th>Estado</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {usuarios.map((usuario) => (
                    <tr key={usuario.cedula}>
                      <td className="bq-mono">{usuario.cedula}</td>
                      <td>{usuario.nombre}</td>
                      <td>{usuario.nombreRol}</td>
                      <td>
                        <span className={`bq-estado ${usuario.activo ? 'bq-estado-exito' : 'bq-estado-neutro'}`}>
                          {usuario.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td>
                        {usuario.cedula !== sesion.cedula && (
                          <button type="button" className="bq-btn bq-btn-texto bq-btn-sm" onClick={() => editar(usuario)}>
                            Editar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {usuarios.length === 0 && (
                    <tr>
                      <td colSpan={5} className="bq-texto-2">
                        No hay usuarios para mostrar.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="bq-acciones">
              <button
                type="button"
                className="bq-btn bq-btn-secundario bq-btn-sm"
                disabled={pagina === 0}
                onClick={() => establecerPagina(pagina - 1)}
              >
                Anterior
              </button>
              <span className="bq-texto-2">
                Página {totalPaginas === 0 ? 0 : pagina + 1} de {totalPaginas}
              </span>
              <button
                type="button"
                className="bq-btn bq-btn-secundario bq-btn-sm"
                disabled={pagina + 1 >= totalPaginas}
                onClick={() => establecerPagina(pagina + 1)}
              >
                Siguiente
              </button>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
