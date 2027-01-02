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
import {
  BookOpen,
  GraduationCap,
  Layers,
  LayoutGrid,
  Plus,
  Upload,
  Users,
} from "lucide-react";
import { db } from "../config/firebase";
import Buscador from "../components/ui/Buscador";
import { useAuth } from "../contexts/AuthContext";
import ImportarEstudiantes from "../components/admin/ImportarEstudiantes";
import { boton, celda } from "../components/ui/Comunes";
import { aviso, confirmar as preguntar, exito } from "../components/ui/Alertas";
import Accion from "../components/ui/Accion";
import Boton from "../components/ui/Boton";
import { datos as mapear } from "../utils/firestore";
import ModalRegistro from "../components/admin/ModalRegistro";
import {
  esquemaCorreo,
  esquemaNivel,
  esquemaNombreSimple,
  esquemaUsuario,
  validarConZod,
} from "../utils/validaciones";

const vistas = {
  usuarios: { titulo: "Usuarios", uno: "usuario", Icono: Users },
  niveles: { titulo: "Niveles", uno: "nivel", Icono: Layers },
  cursos: { titulo: "Cursos", uno: "curso", campo: "curso", Icono: BookOpen },
  especialidades: {
    titulo: "Especialidades",
    uno: "especialidad",
    campo: "especialidad",
    Icono: GraduationCap,
  },
  paralelos: {
    titulo: "Paralelos",
    uno: "paralelo",
    campo: "paralelo",
    Icono: LayoutGrid,
  },
};

export default function AdminPanel() {
  const { usuario } = useAuth();
  const esAdmin = usuario.rol === "admin";

  const [vista, setVista] = useState("usuarios");
  const [editando, setEditando] = useState(null);
  const [buscar, setBuscar] = useState("");
  const [rol, setRol] = useState("estudiante");
  const [importando, setImportando] = useState(false);

  const esUsuarios = vista === "usuarios";
  const esNiveles = vista === "niveles";
  const { uno, campo: campoUsuario } = vistas[vista];
  const actual = editando === "nuevo" ? null : editando;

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

  useEffect(() => {
    const bajas = Object.keys(vistas).map((nombre) =>
      onSnapshot(collection(db, nombre), (s) =>
        setDatos((d) => ({
          ...d,
          [nombre]: mapear(s),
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
    const crudo = Object.fromEntries(new FormData(e.target));

    const esquema = esUsuarios
      ? esquemaUsuario
      : esNiveles
        ? esquemaNivel
        : esquemaNombreSimple;

    const res = validarConZod(esquema, crudo);
    if (!res.ok) return aviso(res.error);

    const d = { ...res.datos };

    if (esUsuarios && !actual) {
      const resCorreo = validarConZod(
        esquemaCorreo.refine((v) => v.length > 0, "El correo es obligatorio."),
        crudo.correo ?? "",
      );
      if (!resCorreo.ok) return aviso(resCorreo.error);
      d.correo = resCorreo.datos;
    }

    if (esUsuarios && esAdmin)
      d.gestor = d.rol === "profesor" && crudo.gestor === "on";

    const repetido =
      !esUsuarios &&
      datos[vista].some(
        (x) =>
          x.id !== actual?.id &&
          x.nombre.toLowerCase() === d.nombre.toLowerCase(),
      );
    if (repetido) return aviso("Ese nombre ya existe");

    try {
      if (actual) {
        const lote = writeBatch(db);
        lote.update(doc(db, vista, actual.id), d);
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
        const ref = doc(db, "usuarios", d.correo);
        if ((await getDoc(ref)).exists())
          return aviso("Ese correo ya está registrado");
        await setDoc(ref, {
          ...d,
          activo: true,
          fechaRegistro: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, vista), {
          ...d,
          fechaCreacion: serverTimestamp(),
        });
      }
      exito("Guardado correctamente");
      setEditando(null);
    } catch (error) {
      aviso("No se pudo guardar: " + error.message);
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
          return aviso(
            "Este nivel tiene usuarios o clases. Cámbialos o elimínalos primero.",
          );
      }
      if (
        campoUsuario &&
        datos.usuarios.some((u) => u[campoUsuario] === actual.nombre)
      )
        return aviso(
          "Hay estudiantes usando este registro. Cámbialos primero.",
        );
      if (
        !(await preguntar(`¿Eliminar "${actual.nombre}"?`, { peligro: true }))
      )
        return;
      await deleteDoc(doc(db, vista, actual.id));
      exito("Eliminado correctamente");
      setEditando(null);
    } catch (error) {
      aviso("No se pudo eliminar: " + error.message);
    }
  }

  async function cambiarEstado() {
    try {
      await updateDoc(doc(db, "usuarios", actual.id), {
        activo: !actual.activo,
      });
      exito("Estado de la cuenta actualizado");
      setEditando(null);
    } catch (error) {
      aviso("No se pudo cambiar: " + error.message);
    }
  }

  const ordenRol = { admin: 1, profesor: 2, asistente: 3, estudiante: 4 };

  const filas = ordenar(
    datos[vista].filter((x) =>
      [x.nombre, x.correo, x.curso, x.paralelo, x.especialidad]
        .join(" ")
        .toLowerCase()
        .includes(buscar.toLowerCase()),
    ),
  ).sort((a, b) => (ordenRol[a.rol] ?? 5) - (ordenRol[b.rol] ?? 5));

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
          <Boton
            key={clave}
            color={vista === clave ? "principal" : "caqui"}
            onClick={() => cambiarVista(clave)}
          >
            <v.Icono size={16} /> {v.titulo}
          </Boton>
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
              type="button"
              onClick={() => setImportando(true)}
              className={`${boton} w-auto! whitespace-nowrap`}
            >
              <Upload size={16} /> Importar desde Excel
            </button>
          )}
          <button
            type="button"
            onClick={() => abrir("nuevo")}
            className={`${boton} w-auto! whitespace-nowrap`}
          >
            <Plus size={16} /> Agregar {uno}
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
                    <Accion tipo="editar" onClick={() => abrir(x)}>
                      Editar
                    </Accion>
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
        <ModalRegistro
          actual={actual}
          uno={uno}
          esUsuarios={esUsuarios}
          esNiveles={esNiveles}
          esAdmin={esAdmin}
          rol={rol}
          setRol={setRol}
          datos={datos}
          ordenar={ordenar}
          alGuardar={guardar}
          alEliminar={eliminar}
          alCambiarEstado={cambiarEstado}
          alCerrar={() => setEditando(null)}
        />
      )}
    </div>
  );
}
