import { estilos } from "../ui/Boton";
import { Save, ExternalLink, CheckSquare } from "lucide-react";
import { useEffect, useState } from "react";
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import Buscador from "../ui/Buscador";
import Modal from "../ui/Modal";

import { useEscala } from "../notas/escala";
import { aviso, exito } from "../ui/Alertas";
import { Modalidad } from "../grupos/Grupal";
import { datos as mapear } from "../../utils/firestore";
import { celdaBase as celda } from "../ui/Comunes";

const campo = "bg-neutral-800 p-2 rounded w-full";

export default function Entregas({ claseInicial = "", tareaInicial = "" }) {
  const { escala, convertir } = useEscala();
  const { usuario } = useAuth();
  const [datos, setDatos] = useState({
    clases: [],
    tareas: [],
    usuarios: [],
    entregasTareas: [],
  });
  const [claseId, setClaseId] = useState(claseInicial);
  const [tareaId, setTareaId] = useState(tareaInicial);
  const [buscar, setBuscar] = useState("");
  const [calificando, setCalificando] = useState(null);

  useEffect(() => {
    const bajas = ["clases", "tareas", "usuarios", "entregasTareas"].map(
      (nombre) =>
        onSnapshot(
          query(
            collection(db, nombre),
            where("nivelId", "==", usuario.nivelId),
          ),
          (s) =>
            setDatos((d) => ({
              ...d,
              [nombre]: mapear(s),
            })),
        ),
    );
    return () => bajas.forEach((baja) => baja());
  }, [usuario.nivelId]);

  const tareas = datos.tareas.filter((t) => t.claseId === claseId);
  const tarea = tareas.find((t) => t.id === tareaId);

  const todas = tarea
    ? datos.usuarios
        .filter((u) => u.rol === "estudiante")
        .map((u) => {
          const entrega = datos.entregasTareas.find(
            (e) => e.tareaId === tarea.id && e.estudianteId === u.correo,
          );
          const estado = entrega?.calificado
            ? "Calificada"
            : entrega
              ? "Por calificar"
              : new Date() > tarea.fechaLimite?.toDate()
                ? "Vencida"
                : "Pendiente";
          return { u, entrega, estado };
        })
        .sort(
          (a, b) =>
            (b.estado === "Por calificar") - (a.estado === "Por calificar") ||
            a.u.nombre.localeCompare(b.u.nombre),
        )
    : [];

  const filas = todas.filter(({ u, estado }) =>
    `${u.nombre} ${u.curso ?? ""} ${u.paralelo ?? ""} ${estado}`
      .toLowerCase()
      .includes(buscar.toLowerCase()),
  );
  const contar = (estado) => todas.filter((f) => f.estado === estado).length;
  const porCalificar = datos.tareas
    .map((t) => ({
      t,
      clase: datos.clases.find((c) => c.id === t.claseId)?.titulo,
      n: datos.entregasTareas.filter((e) => e.tareaId === t.id && !e.calificado)
        .length,
    }))
    .filter((x) => x.n > 0)
    .sort((a, b) => a.t.fechaLimite?.toMillis() - b.t.fechaLimite?.toMillis());
  // Grupo del estudiante que se está calificando
  const grupo = tarea?.grupos?.find((g) =>
    g.miembros.includes(calificando?.u.correo),
  );

  async function calificar(e) {
    e.preventDefault();
    const { nota, comentario, todos } = Object.fromEntries(
      new FormData(e.target),
    );
    const valor = Number(nota);
    if (nota.trim() === "" || !(valor >= 0 && valor <= escala))
      return aviso(`Escribe una nota entre 0 y ${escala}`);
    const correos = todos ? grupo.miembros : [calificando.u.correo];
    const calificacion = {
      nota: (Number(nota) * 10) / escala,
      comentarioProfesor: comentario,
      calificado: true,
    };
    try {
      const lote = writeBatch(db);
      correos.forEach((correo) => {
        const id = `${tarea.id}_${correo}`;
        const existe = datos.entregasTareas.find(
          (x) => x.tareaId === tarea.id && x.estudianteId === correo,
        );
        if (existe)
          lote.update(doc(db, "entregasTareas", existe.id), calificacion);
        // No entregó: se crea el registro solo con la nota
        else
          lote.set(doc(db, "entregasTareas", id), {
            tareaId: tarea.id,
            nivelId: usuario.nivelId,
            estudianteId: correo,
            nombreEstudiante:
              datos.usuarios.find((u) => u.correo === correo)?.nombre ?? correo,
            enlace: "",
            fechaEntrega: null,
            ...calificacion,
          });
      });
      await lote.commit();
      exito("Calificación guardada");
      setCalificando(null);
    } catch (error) {
      aviso("No se pudo calificar: " + error.message, "error");
    }
  }

  return (
    <div className="w-full max-w-none! px-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl">Entregas de tareas</h2>

        {tarea && (
          <div className="w-full sm:w-72 sm:ml-auto">
            <Buscador
              valor={buscar}
              alCambiar={setBuscar}
              texto="Buscar estudiante o estado..."
            />
          </div>
        )}
      </div>
      {porCalificar.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="font-bold text-[#C9A86C]">Pendientes de calificar</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 max-h-48 overflow-y-auto">
            {porCalificar.map(({ t, clase, n }) => (
              <button
                key={t.id}
                onClick={() => {
                  setClaseId(t.claseId);
                  setTareaId(t.id);
                  setBuscar("");
                }}
                className={`flex items-center gap-3 p-3 rounded-xl border text-left cursor-pointer hover:bg-white/10 ${tareaId === t.id ? "border-[#22C55E] bg-[#0F5A3A]/40" : "border-[#C9A86C]/50"}`}
              >
                <span className="flex-1 min-w-0">
                  <span className="block font-bold truncate">{t.titulo}</span>
                  <span className="block text-xs opacity-70 truncate">
                    {clase}
                  </span>
                </span>
                <span className="min-w-6 px-1.5 rounded-full bg-red-600 text-white text-xs font-bold text-center leading-6">
                  {n}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-col sm:flex-row gap-3">
        <select
          value={claseId}
          onChange={(e) => {
            setClaseId(e.target.value);
            setTareaId("");
          }}
          className={campo}
        >
          <option value="">1. Elige una clase</option>
          {datos.clases.map((c) => (
            <option key={c.id} value={c.id}>
              {c.titulo}
            </option>
          ))}
        </select>
        <select
          value={tareaId}
          onChange={(e) => setTareaId(e.target.value)}
          disabled={!claseId}
          className={campo}
        >
          <option value="">2. Elige una tarea</option>
          {tareas.map((t) => (
            <option key={t.id} value={t.id}>
              {t.titulo}
            </option>
          ))}
        </select>
      </div>

      {tarea && (
        <>
          <Modalidad tarea={tarea} />
          <p className="text-sm">
            Por calificar: {contar("Por calificar")} · Calificadas:{" "}
            {contar("Calificada")} · Sin entregar:{" "}
            {contar("Pendiente") + contar("Vencida")}
          </p>
          <div className="overflow-auto max-h-[55vh] border border-[#C9A86C] rounded-xl">
            <table className="w-full text-sm text-left">
              <thead className="sticky top-0 bg-[#0F5A3A]">
                <tr>
                  {[
                    "Estudiante",
                    "Curso",
                    "Estado",
                    "Entrega",
                    "Nota",
                    "Acciones",
                  ].map((c) => (
                    <th key={c} className="p-2">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filas.map((f) => (
                  <tr key={f.u.id}>
                    <td className={celda}>
                      {f.u.nombre}
                      {tarea.modalidad === "grupal" && (
                        <span className="block text-xs text-[#00B8FF]">
                          Grupo{" "}
                          {(tarea.grupos?.findIndex((g) =>
                            g.miembros.includes(f.u.correo),
                          ) ?? -1) + 1 || "sin asignar"}
                        </span>
                      )}
                    </td>
                    <td className={celda}>
                      {f.u.curso} {f.u.paralelo}
                    </td>
                    <td className={celda}>{f.estado}</td>
                    <td className={celda}>
                      {f.entrega?.enlace ? (
                        <a
                          href={f.entrega.enlace}
                          target="_blank"
                          rel="noreferrer"
                          className={estilos({
                            color: "azul",
                            tamano: "chico",
                          })}
                        >
                          <ExternalLink size={14} />
                          Abrir
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className={celda}>
                      {f.entrega?.calificado ? convertir(f.entrega.nota) : "—"}
                    </td>
                    <td className={celda}>
                      {(f.entrega || f.estado === "Vencida") && (
                        <button
                          onClick={() => setCalificando(f)}
                          className={estilos({
                            color: "verde",
                            tamano: "chico",
                          })}
                        >
                          <CheckSquare size={14} />
                          Calificar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {calificando && (
        <Modal
          titulo={calificando.u.nombre}
          alCerrar={() => setCalificando(null)}
        >
          <form onSubmit={calificar} noValidate className="flex flex-col gap-3">
            {calificando.entrega?.enlace ? (
              <a
                href={calificando.entrega.enlace}
                target="_blank"
                rel="noreferrer"
                className={`${estilos({ color: "azul", tamano: "chico" })} self-start`}
              >
                <ExternalLink size={14} />
                Abrir entrega
              </a>
            ) : (
              <p className="text-sm text-red-400">No entregó esta tarea</p>
            )}
            <input
              name="nota"
              type="number"
              min="0"
              max={escala}
              step="0.01"
              required
              autoFocus
              placeholder={`Nota (0 a ${escala})`}
              defaultValue={
                calificando.entrega?.calificado
                  ? convertir(calificando.entrega.nota)
                  : ""
              }
              className={campo}
            />
            <p className="text-sm opacity-70">Calificación sobre {escala}</p>
            <textarea
              name="comentario"
              rows="4"
              placeholder="Comentario"
              defaultValue={calificando.entrega?.comentarioProfesor}
              className={campo}
            />
            {grupo?.miembros.length > 1 && (
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  name="todos"
                  defaultChecked={!calificando.entrega?.calificado}
                />
                Calificar a todo el grupo: {grupo.nombres.join(", ")}
              </label>
            )}
            <button className={estilos()}>
              <Save size={16} />
              Guardar nota
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
