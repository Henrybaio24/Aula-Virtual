import { estilos } from "../ui/Boton";
import { Pencil } from "lucide-react";
import { useState, useRef } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import Modal from "../ui/Modal";
import DetalleTarea, { fecha } from "./DetalleTarea";
import {
  BotonesForm,
  Rejilla,
  Tarjeta,
  campo,
  datosDe,
  fechaLocal,
  intentar,
  useColeccion,
} from "../ui/Comunes";

import { aviso } from "../ui/Alertas";
import SelectorGrupos from "../grupos/SelectorGrupos";
import { confirmar as preguntar } from "../ui/Alertas";
import { exito } from "../ui/Alertas";
import { esquemaTarea, validarConZod } from "../../utils/validaciones";

export default function Tareas({ claseId }) {
  const { usuario } = useAuth();
  const esProfe = usuario.rol === "profesor";
  const tareas = useColeccion("tareas", "nivelId", usuario.nivelId);
  const entregas = useColeccion(
    "entregasTareas",
    esProfe ? "nivelId" : "estudianteId",
    esProfe ? usuario.nivelId : usuario.correo,
  );
  const [modal, setModal] = useState(null);
  const [abiertaId, setAbiertaId] = useState(null);
  const seleccion = useRef();
  const cerrar = () => setModal(null);
  const abierta = tareas.find((t) => t.id === abiertaId);

  const visibles = tareas
    .filter((t) => t.claseId === claseId)
    .sort((a, b) => a.fechaLimite - b.fechaLimite);
  const deTarea = (t) => entregas.filter((x) => x.tareaId === t.id);

  function guardar(e) {
    e.preventDefault();
    const res = validarConZod(esquemaTarea, datosDe(e));
    if (!res.ok) return aviso(res.error);
    const antes = modal.item?.fechaLimite.toDate().getTime();
    if (
      res.datos.fechaLimite <= new Date() &&
      res.datos.fechaLimite.getTime() !== antes
    )
      return aviso("La fecha límite debe ser futura");

    const { sinGrupo, datos } = seleccion.current;
    if (sinGrupo) return aviso("Todos deben tener grupo o trabajar solos");

    const d = { ...res.datos, ...datos };
    intentar(async () => {
      if (modal.item) await updateDoc(doc(db, "tareas", modal.item.id), d);
      else
        await addDoc(collection(db, "tareas"), {
          ...d,
          claseId,
          nivelId: usuario.nivelId,
          profesorId: usuario.correo,
          creada: serverTimestamp(),
        });
      exito("Guardado correctamente");
      cerrar();
    });
  }

  async function eliminar() {
    if (deTarea(modal.item).length > 0)
      return aviso(
        "No se puede eliminar: esta tarea ya tiene entregas o notas registradas",
      );
    if (
      !(await preguntar(`¿Eliminar "${modal.item.titulo}"?`, { peligro: true }))
    )
      return;
    intentar(async () => {
      await deleteDoc(doc(db, "tareas", modal.item.id));
      exito("Eliminado correctamente");
      cerrar();
    });
  }

  return (
    <div className="w-full">
      <Rejilla
        items={visibles}
        nuevo={esProfe && "Nueva tarea"}
        alCrear={() => setModal({})}
      >
        {(t) => (
          <Tarjeta
            key={t.id}
            titulo={
              <span className="flex flex-wrap items-center gap-2">
                {t.titulo}
                <span className="rounded-full border border-[#00B8FF]/40 bg-[#00B8FF]/10 px-2 py-0.5 text-xs font-medium text-[#00B8FF]">
                  {t.modalidad === "grupal" ? "Grupal" : "Individual"}
                </span>
              </span>
            }
            pie={
              <span className="flex flex-wrap gap-x-4 gap-y-1">
                <span>Creada: {fecha(t.creada)}</span>
                <span>Vence: {fecha(t.fechaLimite)}</span>
              </span>
            }
            alAbrir={() => setAbiertaId(t.id)}
          >
            {esProfe && (
              <button
                onClick={() => setModal({ item: t })}
                className={estilos({ color: "caqui", tamano: "chico" })}
              >
                <Pencil size={14} />
                Editar
              </button>
            )}
          </Tarjeta>
        )}
      </Rejilla>

      {abierta && (
        <DetalleTarea
          tarea={abierta}
          entregas={deTarea(abierta)}
          alVolver={() => setAbiertaId(null)}
          alEditar={() => setModal({ item: abierta })}
        />
      )}

      {modal && (
        <Modal
          titulo={modal.item ? "Editar tarea" : "Nueva tarea"}
          alCerrar={cerrar}
          ancho="max-w-4xl"
        >
          <form onSubmit={guardar} noValidate className="flex flex-col gap-3">
            <input
              name="titulo"
              placeholder="Título"
              defaultValue={modal.item?.titulo}
              className={campo}
            />
            <textarea
              name="descripcion"
              rows="6"
              placeholder="Instrucciones"
              defaultValue={modal.item?.descripcion}
              className={campo}
            />
            <label className="text-sm">
              Fecha límite
              <input
                name="fechaLimite"
                type="datetime-local"
                className={campo}
                defaultValue={
                  modal.item && fechaLocal(modal.item.fechaLimite.toDate())
                }
              />
            </label>
            <select
              name="categoria"
              defaultValue={modal.item?.categoria ?? "Formativa"}
              className={campo}
            >
              <option value="Formativa">Formativa (deberes y trabajos)</option>
              <option value="Sumativa">Sumativa (examen o proyecto)</option>
            </select>
            <SelectorGrupos tarea={modal.item} resultado={seleccion} />
            <BotonesForm alEliminar={modal.item && eliminar} />
          </form>
        </Modal>
      )}
    </div>
  );
}
