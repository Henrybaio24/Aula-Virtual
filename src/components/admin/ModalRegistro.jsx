import { Save } from "lucide-react";
import Modal from "../ui/Modal";
import Accion from "../ui/Accion";
import { boton, campo } from "../ui/Comunes";

export default function ModalRegistro({
  actual,
  uno,
  esUsuarios,
  esNiveles,
  esAdmin,
  rol,
  setRol,
  datos,
  ordenar,
  alGuardar,
  alEliminar,
  alCambiarEstado,
  alCerrar,
}) {
  const lista = (name, coleccion, texto, obligatorio = true) => (
    <select
      name={name}
      required={obligatorio}
      defaultValue={actual?.[name] ?? ""}
      className={campo}
    >
      <option value="">{texto}</option>
      {ordenar(datos[coleccion]).map((x) => (
        <option key={x.id} value={name === "nivelId" ? x.id : x.nombre}>
          {x.nombre}
        </option>
      ))}
    </select>
  );

  return (
    <Modal
      titulo={`${actual ? "Editar" : "Agregar"} ${uno}`}
      alCerrar={alCerrar}
    >
      <form onSubmit={alGuardar} noValidate className="flex flex-col gap-3">
        <input
          name="nombre"
          placeholder="Nombre"
          autoFocus
          defaultValue={actual?.nombre}
          className={campo}
        />
        {esNiveles && (
          <textarea
            name="descripcion"
            rows="5"
            placeholder="Descripción"
            defaultValue={actual?.descripcion}
            className={campo}
          />
        )}
        {esUsuarios && (
          <>
            {actual ? (
              <p className="text-sm opacity-70">{actual.correo}</p>
            ) : (
              <input
                name="correo"
                type="email"
                placeholder="Correo de Google"
                className={campo}
              />
            )}
            <select
              name="rol"
              value={rol}
              onChange={(e) => setRol(e.target.value)}
              className={campo}
            >
              <option value="estudiante">Estudiante</option>
              <option value="profesor">Profesor</option>
              {esAdmin && (
                <option value="asistente">Asistente (solo gestión)</option>
              )}
            </select>
            {rol !== "asistente" &&
              lista("nivelId", "niveles", "Elige un nivel")}
            {esAdmin && rol === "profesor" && (
              <label className="flex gap-2 items-center">
                <input
                  type="checkbox"
                  name="gestor"
                  defaultChecked={actual?.gestor}
                />
                Permitir administrar (menú Gestión)
              </label>
            )}
            {rol === "estudiante" && (
              <>
                {lista("curso", "cursos", "Elige un curso")}
                {lista("paralelo", "paralelos", "Elige un paralelo")}
                {lista(
                  "especialidad",
                  "especialidades",
                  "Especialidad (si aplica)",
                  false,
                )}
              </>
            )}
          </>
        )}
        <button type="submit" className={boton}>
          <Save size={16} /> {actual ? "Guardar cambios" : "Guardar"}
        </button>
        {actual && (
          <div className="flex justify-between border-t border-neutral-800 pt-3">
            {esUsuarios ? (
              <Accion tipo="estado" onClick={alCambiarEstado}>
                {actual.activo ? "Desactivar cuenta" : "Activar cuenta"}
              </Accion>
            ) : (
              <Accion tipo="eliminar" onClick={alEliminar} className="ml-auto">
                Eliminar
              </Accion>
            )}
          </div>
        )}
      </form>
    </Modal>
  );
}
