import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { arrayUnion, doc, onSnapshot, setDoc } from "firebase/firestore";
import {
  Award,
  Bell,
  CheckCheck,
  ClipboardList,
  FileCheck,
  X,
} from "lucide-react";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import { finDe, intentar, useColeccion } from "../ui/Comunes";
import DetalleTarea, { fecha } from "../tareas/DetalleTarea";
import Pruebas from "../pruebas/Pruebas";

import { useEscala } from "../notas/escala";

export default function Notificaciones() {
  const { usuario } = useAuth();
  const { escala, convertir } = useEscala();
  const tareas = useColeccion("tareas", "nivelId", usuario.nivelId);
  const pruebas = useColeccion("pruebas", "nivelId", usuario.nivelId);
  const entregas = useColeccion(
    "entregasTareas",
    "estudianteId",
    usuario.correo,
  );
  const resultados = useColeccion(
    "resultadosPruebas",
    "estudianteId",
    usuario.correo,
  );
  const [leidas, setLeidas] = useState(null);
  const [panel, setPanel] = useState(false);
  const [abierta, setAbierta] = useState(null);
  const cerrar = () => setAbierta(null);

  // Lo leído se guarda en la base de datos, así vale en cualquier dispositivo
  useEffect(
    () =>
      onSnapshot(doc(db, "lecturas", usuario.correo), (s) =>
        setLeidas(s.data()?.ids ?? []),
      ),
    [usuario.correo],
  );

  const marcar = (ids) =>
    ids.length &&
    intentar(() =>
      setDoc(
        doc(db, "lecturas", usuario.correo),
        { ids: arrayUnion(...ids) },
        { merge: true },
      ),
    );

  const lista = [
    ...tareas
      .filter(
        (t) =>
          t.fechaLimite.toDate() > new Date() &&
          !entregas.some((e) => e.tareaId === t.id),
      )
      .map((t) => ({
        id: `t-${t.id}`,
        tipo: "tarea",
        ref: t.id,
        Icono: ClipboardList,
        titulo: "Tarea pendiente",
        texto: t.titulo,
        detalle: `Vence: ${fecha(t.fechaLimite)}`,
      })),
    ...pruebas
      .filter(
        (p) =>
          !resultados.some((r) => r.pruebaId === p.id) &&
          finDe(p, Date.now()) > Date.now(),
      )
      .map((p) => ({
        id: `p-${p.id}`,
        tipo: "prueba",
        ref: p.id,
        modo: "inicio",
        Icono: FileCheck,
        titulo: "Nueva prueba",
        texto: p.titulo,
        detalle: p.abre ? `Abre: ${fecha(p.abre)}` : "Disponible",
      })),
    ...entregas
      .filter((e) => e.calificado && tareas.some((t) => t.id === e.tareaId))
      .map((e) => ({
        id: `ne-${e.id}-${e.nota}`,
        tipo: "tarea",
        ref: e.tareaId,
        Icono: Award,
        titulo: "Tarea calificada",
        texto: tareas.find((t) => t.id === e.tareaId).titulo,
        detalle: `${convertir(e.nota)}/${escala}`,
      })),
    ...resultados
      .filter(
        (r) =>
          r.estado === "calificado" && pruebas.some((p) => p.id === r.pruebaId),
      )
      .map((r) => ({
        id: `nr-${r.id}-${r.nota}`,
        tipo: "prueba",
        ref: r.pruebaId,
        modo: "revision",
        Icono: Award,
        titulo: "Prueba calificada",
        texto: pruebas.find((p) => p.id === r.pruebaId).titulo,
        detalle: `${convertir(r.nota)}/${escala}`,
      })),
  ];
  const sinLeer = leidas ? lista.filter((n) => !leidas.includes(n.id)) : [];
  const ordenada = [...sinLeer, ...lista.filter((n) => !sinLeer.includes(n))];

  function abrir(n) {
    marcar([n.id]);
    setPanel(false);
    setAbierta(n);
  }

  const tarea =
    abierta?.tipo === "tarea" && tareas.find((t) => t.id === abierta.ref);

  return (
    <>
      <button
        onClick={() => setPanel(true)}
        aria-label="Notificaciones"
        className="relative cursor-pointer"
      >
        <Bell />
        {sinLeer.length > 0 && (
          <span className="absolute -top-2 -right-2 bg-red-600 text-white text-xs rounded-full px-1.5">
            {sinLeer.length}
          </span>
        )}
      </button>

      {panel &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-black/60 flex justify-end"
            onClick={() => setPanel(false)}
          >
            <aside
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm h-full bg-[#121212] border-l border-[#C9A86C] flex flex-col"
            >
              <header className="bg-[#0F5A3A] p-4 flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-bold">Notificaciones</h2>
                  <p className="text-sm">
                    {sinLeer.length
                      ? `${sinLeer.length} sin leer`
                      : "Todo al día"}
                  </p>
                </div>
                <button
                  onClick={() => setPanel(false)}
                  aria-label="Cerrar"
                  className="cursor-pointer"
                >
                  <X />
                </button>
              </header>

              {sinLeer.length > 0 && (
                <button
                  onClick={() => marcar(sinLeer.map((n) => n.id))}
                  className="flex items-center justify-end gap-2 px-4 py-3 text-sm text-[#00B8FF] border-b border-neutral-800 cursor-pointer"
                >
                  <CheckCheck size={16} /> Marcar todas como leídas
                </button>
              )}

              <ul className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
                {ordenada.length === 0 && (
                  <li className="text-center opacity-70 py-10">
                    No tienes notificaciones
                  </li>
                )}
                {ordenada.map((n) => {
                  const nueva = sinLeer.includes(n);
                  return (
                    <li key={n.id}>
                      <button
                        onClick={() => abrir(n)}
                        className={`w-full flex gap-3 items-start text-left rounded-xl p-3 border cursor-pointer hover:border-[#00B8FF] ${nueva ? "bg-neutral-900 border-[#22C55E]" : "border-neutral-800 opacity-60"}`}
                      >
                        <span className="rounded-full p-2 bg-[#0F5A3A]">
                          <n.Icono size={18} />
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-xs text-[#C9A86C]">
                            {n.titulo}
                          </span>
                          <span className="block font-bold truncate">
                            {n.texto}
                          </span>
                          <span className="block text-xs opacity-70">
                            {n.detalle}
                          </span>
                        </span>
                        {nueva && (
                          <span
                            aria-label="Sin leer"
                            className="size-2.5 mt-1 rounded-full bg-[#22C55E]"
                          />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </aside>
          </div>,
          document.body,
        )}

      {tarea &&
        createPortal(
          <DetalleTarea
            tarea={tarea}
            entregas={entregas.filter((e) => e.tareaId === tarea.id)}
            alVolver={cerrar}
            volver="Volver"
          />,
          document.body,
        )}

      {abierta?.tipo === "prueba" &&
        createPortal(
          <Pruebas
            soloVista={{ modo: abierta.modo, id: abierta.ref }}
            alSalir={cerrar}
            textoVolver="Volver"
          />,
          document.body,
        )}
    </>
  );
}
