import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "../config/firebase";
import Buscador from "../components/ui/Buscador";
import Modal from "../components/ui/Modal";
import { useAuth } from "../contexts/AuthContext";
import ImportarEstudiantes from "../components/admin/ImportarEstudiantes";
import { boton } from "../components/ui/Comunes";

const campo = "bg-neutral-800 p-2 rounded w-full";
const celda = "p-2 border-b border-neutral-800 text-left";

const vistas = {
  usuarios: { titulo: "Usuarios", uno: "usuario" },
  niveles: { titulo: "Niveles", uno: "nivel" },
  cursos: { titulo: "Cursos", uno: "curso", campo: "curso" },
  especialidades: {
    titulo: "Especialidades",
    uno: "especialidad",
    campo: "especialidad",
  },
  paralelos: { titulo: "Paralelos", uno: "paralelo", campo: "paralelo" },
};

export default function AdminPanel() {
  const { usuario } = useAuth();
  const esAdmin = usuario.rol === "admin";
  // Solo el admin puede tocar cuentas de admin, asistentes y profesores con gestión
  const puedeEditar = (x) =>
    x.rol !== "admin" &&
    (esAdmin || !esUsuarios || (x.rol !== "asistente" && !x.gestor));
  const [datos, setDatos] = useState({
    usuarios: [],
    niveles: [],
    cursos: [],
    especialidades: [],
    paralelos: [],
  });
  const [vista, setVista] = useState("usuarios");
  const [editando, setEditando] = useState(null);
  const [buscar, setBuscar] = useState("");
  const [rol, setRol] = useState("estudiante");
  const [importando, setImportando] = useState(false);

  const esUsuarios = vista === "usuarios";
  const esNiveles = vista === "niveles";
  const { uno, campo: campoUsuario } = vistas[vista];
  const actual = editando === "nuevo" ? null : editando;

  useEffect(() => {
    const bajas = Object.keys(vistas).map((nombre) =>
      onSnapshot(collection(db, nombre), (s) =>
        setDatos((d) => ({
          ...d,
          [nombre]: s.docs.map((x) => ({ id: x.id, ...x.data() })),
        })),
      ),
    );
    return () => bajas.forEach((baja) => baja());
  }, []);

  const ordenar = (lista) =>
    [...lista].sort((a, b) =>
      a.nombre.localeCompare(b.nombre, "es", { numeric: true }),
    );
  const nombreNivel = (id) =>
    datos.niveles.find((n) => n.id === id)?.nombre ?? "—";

  function abrir(item) {
    setRol(item.rol ?? "estudiante");
    setEditando(item);
  }

  function cambiarVista(v) {
    setVista(v);
    setEditando(null);
    setBuscar("");
  }

  async function guardar(e) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    d.nombre = d.nombre.trim();
    if (esUsuarios && esAdmin)
      d.gestor = d.rol === "profesor" && d.gestor === "on";
    const repetido =
      !esUsuarios &&
      datos[vista].some(
        (x) =>
          x.id !== actual?.id &&
          x.nombre.toLowerCase() === d.nombre.toLowerCase(),
      );
    if (repetido) return alert("Ese nombre ya existe");

    try {
      if (actual) {
        const lote = writeBatch(db);
        lote.update(doc(db, vista, actual.id), d);
        // Si cambia el nombre de un curso, especialidad o paralelo, se actualizan sus usuarios
        if (campoUsuario && d.nombre !== actual.nombre) {
          datos.usuarios
            .filter((u) => u[campoUsuario] === actual.nombre)
            .forEach((u) =>
              lote.update(doc(db, "usuarios", u.id), {
                [campoUsuario]: d.nombre,
              }),
            );
        }
        await lote.commit();
      } else if (esUsuarios) {
        const correo = d.correo.trim().toLowerCase();
        const ref = doc(db, "usuarios", correo);
        if ((await getDoc(ref)).exists())
          return alert("Ese correo ya está registrado");
        await setDoc(ref, {
          ...d,
          correo,
          activo: true,
          fechaRegistro: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, vista), {
          ...d,
          fechaCreacion: serverTimestamp(),
        });
      }
      setEditando(null);
    } catch (error) {
      alert("No se pudo guardar: " + error.message);
    }
  }

  async function eliminar() {
    try {
      if (esNiveles) {
        const clases = await getDocs(
          query(collection(db, "clases"), where("nivelId", "==", actual.id)),
        );
        if (
          !clases.empty ||
          datos.usuarios.some((u) => u.nivelId === actual.id)
        )
          return alert(
            "Este nivel tiene usuarios o clases. Cámbialos o elimínalos primero.",
          );
      }
      if (
        campoUsuario &&
        datos.usuarios.some((u) => u[campoUsuario] === actual.nombre)
      )
        return alert(
          "Hay estudiantes usando este registro. Cámbialos primero.",
        );
      if (!confirm(`¿Eliminar "${actual.nombre}"?`)) return;
      await deleteDoc(doc(db, vista, actual.id));
      setEditando(null);
    } catch (error) {
      alert("No se pudo eliminar: " + error.message);
    }
  }

  async function cambiarEstado() {
    try {
      await updateDoc(doc(db, "usuarios", actual.id), {
        activo: !actual.activo,
      });
      setEditando(null);
    } catch (error) {
      alert("No se pudo cambiar: " + error.message);
    }
  }

  // Lista desplegable con lo creado en cada pestaña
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

  const filas = ordenar(
    datos[vista].filter((x) =>
      [x.nombre, x.correo, x.curso, x.paralelo, x.especialidad]
        .join(" ")
        .toLowerCase()
        .includes(buscar.toLowerCase()),
    ),
  );

  const columnas = esUsuarios
    ? [
        "Nombre",
        "Correo",
        "Rol",
        "Nivel",
        "Especialidad",
        "Curso",
        "Paralelo",
        "Estado",
        "Acciones",
      ]
    : esNiveles
      ? ["Nombre", "Descripción", "Acciones"]
      : ["Nombre", "Estudiantes", "Acciones"];

  return (
    <div className="w-full max-w-none! px-4 flex flex-col gap-3">
      <div className="flex flex-wrap justify-center gap-2">
        {Object.entries(vistas).map(([clave, v]) => (
          <button
            key={clave}
            onClick={() => cambiarVista(clave)}
            className={`px-4 py-2 rounded-full cursor-pointer ${vista === clave ? "bg-[#22C55E] text-[#121212]" : "border border-[#C9A86C]"}`}
          >
            {v.titulo}
          </button>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="w-full lg:flex-1">
          <Buscador
            valor={buscar}
            alCambiar={setBuscar}
            texto={`Buscar ${uno}...`}
          />
        </div>

        <div className="flex gap-3 lg:ml-auto shrink-0">
          {esUsuarios && (
            <button
              onClick={() => setImportando(true)}
              className={`${boton} w-auto! whitespace-nowrap`}
            >
              Importar desde Excel
            </button>
          )}
          <button
            onClick={() => abrir("nuevo")}
            className={`${boton} w-auto! whitespace-nowrap`}
          >
            + Agregar {uno}
          </button>
        </div>
      </div>

      <p className="text-sm opacity-70">{filas.length} registros</p>
      <div className="overflow-auto max-h-[60vh] border border-[#C9A86C] rounded-xl">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-[#0F5A3A]">
            <tr>
              {columnas.map((c) => (
                <th key={c} className="p-2 text-left">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((x) => (
              <tr key={x.id}>
                <td className={celda}>{x.nombre}</td>
                {esUsuarios ? (
                  [
                    x.correo,
                    x.gestor ? "profesor (gestión)" : x.rol,
                    nombreNivel(x.nivelId),
                    x.especialidad,
                    x.curso,
                    x.paralelo,
                    x.activo ? "Activo" : "Inactivo",
                  ].map((valor, i) => (
                    <td key={i} className={celda}>
                      {valor || "—"}
                    </td>
                  ))
                ) : (
                  <td className={celda}>
                    {esNiveles
                      ? x.descripcion
                      : datos.usuarios.filter(
                          (u) => u[campoUsuario] === x.nombre,
                        ).length}
                  </td>
                )}
                <td className={celda}>
                  {puedeEditar(x) && (
                    <button
                      onClick={() => abrir(x)}
                      className="text-[#00B8FF] cursor-pointer"
                    >
                      Editar
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {importando && (
        <ImportarEstudiantes
          datos={datos}
          alCerrar={() => setImportando(false)}
        />
      )}
      {editando && (
        <Modal
          titulo={`${actual ? "Editar" : "Agregar"} ${uno}`}
          alCerrar={() => setEditando(null)}
        >
          <form onSubmit={guardar} className="flex flex-col gap-3">
            <input
              name="nombre"
              placeholder="Nombre"
              required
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
                    required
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
            <button className={boton}>
              {actual ? "Guardar cambios" : "Guardar"}
            </button>
            {actual && (
              <div className="flex justify-between border-t border-neutral-800 pt-3">
                {esUsuarios && (
                  <button
                    type="button"
                    onClick={cambiarEstado}
                    className="text-[#C9A86C] cursor-pointer"
                  >
                    {actual.activo ? "Desactivar cuenta" : "Activar cuenta"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={eliminar}
                  className="text-red-400 cursor-pointer ml-auto"
                >
                  Eliminar
                </button>
              </div>
            )}
          </form>
        </Modal>
      )}
    </div>
  );
}
