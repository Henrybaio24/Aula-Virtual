import { useState } from "react";
import { createPortal } from "react-dom";
import { ClipboardList, FileCheck } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { fechaLocal, finDe, useColeccion } from "../ui/Comunes";
import DetalleTarea, { fecha } from "../tareas/DetalleTarea";
import Entregas from "../tareas/Entregas";
import PantallaCompleta from "../ui/PantallaCompleta";
import Pruebas from "../pruebas/Pruebas";

import { useEscala } from "../notas/escala";

export default function Agenda() {
  const { usuario } = useAuth();
  const { escala, convertir } = useEscala();
  const esProfe = usuario.rol === "profesor";
  const campoFiltro = esProfe ? "nivelId" : "estudianteId";
  const valor = esProfe ? usuario.nivelId : usuario.correo;
  const clases = useColeccion("clases", "nivelId", usuario.nivelId);
  const tareas = useColeccion("tareas", "nivelId", usuario.nivelId);
  const pruebas = useColeccion("pruebas", "nivelId", usuario.nivelId);
  const entregas = useColeccion("entregasTareas", campoFiltro, valor);
  const resultados = useColeccion("resultadosPruebas", campoFiltro, valor);
  const [pestana, setPestana] = useState(0);
  const [abierto, setAbierto] = useState(null); // lo que se tocó en la agenda
  const cerrar = () => setAbierto(null);
  const nombres = esProfe
    ? ["Por revisar", "Publicadas"]
    : ["Por hacer", "Enviadas"];

  const base = (x, tipo, cierre) => ({
    id: x.id,
    tipo,
    titulo: x.titulo,
    cierre: cierre?.toDate() ?? null,
    clase: clases.find((c) => c.id === x.claseId)?.titulo ?? "",
  });

  const hoy = fechaLocal(new Date()).slice(0, 10);
  const abierta = (x) =>
    esProfe || !(clases.find((c) => c.id === x.claseId)?.inicio > hoy);

  const items = [
    ...tareas.filter(abierta).map((t) => {
      const propias = entregas.filter((e) => e.tareaId === t.id);
      const porRevisar = propias.filter((e) => !e.calificado).length;
      const mia = propias[0];
      const item = base(t, "Tarea", t.fechaLimite);
      if (esProfe)
        return {
          ...item,
          pendiente: porRevisar > 0,
          estado: porRevisar
            ? `${porRevisar} por calificar`
            : `${propias.filter((e) => e.enlace).length} entregas`,
        };
      return {
        ...item,
        pendiente: !mia && item.cierre > new Date(),
        enviada: !!mia,
        estado: mia?.calificado
          ? `${convertir(mia.nota)}/${escala}`
          : mia
            ? "Entregada"
            : "Pendiente",
      };
    }),
    ...pruebas.filter(abierta).map((p) => {
      const propios = resultados.filter((r) => r.pruebaId === p.id);
      const porRevisar = propios.filter(
        (r) => r.estado === "pendiente_revision",
      ).length;
      const mio = propios[0];
      const item = { ...base(p, "Prueba", p.cierra), abre: p.abre?.toDate() };
      if (esProfe)
        return {
          ...item,
          pendiente: porRevisar > 0,
          estado: porRevisar
            ? `${porRevisar} por calificar`
            : `${propios.length} rendidas`,
        };
      const enviada = mio && mio.estado !== "en_curso";
      const disponible = mio
        ? Date.now() < finDe(p, mio.inicio, mio.reabiertaHasta)
        : !item.cierre || item.cierre > new Date();
      return {
        ...item,
        enviada,
        pendiente: !enviada && disponible,
        estado:
          mio?.estado === "calificado"
            ? `${convertir(mio.nota)}/${escala}`
            : enviada
              ? "Enviada"
              : mio
                ? "En curso"
                : "Disponible",
      };
    }),
  ];

  const lista = items
    .filter((x) => (pestana === 0 ? x.pendiente : esProfe || x.enviada))
    .sort(
      (a, b) =>
        ((a.cierre?.getTime() ?? 8e15) - (b.cierre?.getTime() ?? 8e15)) *
        (pestana === 0 ? 1 : -1),
    );

  function vistaDe(x) {
    if (x.tipo === "Prueba") {
      const modo = esProfe
        ? "resultados"
        : x.estado.includes("/")
          ? "revision"
          : "inicio";
      return <Pruebas soloVista={{ modo, id: x.id }} alSalir={cerrar} />;
    }
    const tarea = tareas.find((t) => t.id === x.id);
    if (!tarea) return null;
    return esProfe ? (
      <PantallaCompleta
        ancho="max-w-6xl"
        volver="Volver al inicio"
        alVolver={cerrar}
      >
        <Entregas claseInicial={tarea.claseId} tareaInicial={tarea.id} />
      </PantallaCompleta>
    ) : (
      <DetalleTarea
        tarea={tarea}
        entregas={entregas.filter((e) => e.tareaId === tarea.id)}
        alVolver={cerrar}
        volver="Volver al inicio"
      />
    );
  }

  return (
    <section className="border border-[#C9A86C] rounded-xl p-4 flex flex-col gap-3">
      <div className="flex gap-2">
        {nombres.map((n, i) => (
          <button
            key={n}
            onClick={() => setPestana(i)}
            className={`px-4 py-2 rounded-full cursor-pointer ${pestana === i ? "bg-[#22C55E] text-[#121212]" : "border border-[#C9A86C]"}`}
          >
            {n}
          </button>
        ))}
      </div>
      {lista.length === 0 && (
        <p className="text-center opacity-70 py-4">
          {pestana === 0 ? "Estás al día 🎉" : "Todavía no hay nada"}
        </p>
      )}
      <ul className="flex flex-col gap-2 max-h-80 overflow-y-auto">
        {lista.map((x) => {
          const Icono = x.tipo === "Tarea" ? ClipboardList : FileCheck;
          const pronto =
            x.cierre &&
            x.cierre > new Date() &&
            x.cierre - Date.now() < 86400000;
          return (
            <li key={x.id}>
              <button
                onClick={() => setAbierto(x)}
                className="w-full flex items-center gap-3 text-left bg-neutral-900 rounded-lg p-3 border border-transparent hover:border-[#00B8FF] cursor-pointer"
              >
                <Icono className="shrink-0 text-[#22C55E]" />
                <span className="flex-1 min-w-0">
                  <span className="block font-bold truncate">{x.titulo}</span>
                  <span className="block text-xs opacity-70">
                    {x.tipo} · {x.clase}
                  </span>
                  <span
                    className={`block text-xs ${pronto ? "text-red-400 font-bold" : ""}`}
                  >
                    {x.abre > new Date()
                      ? `Abre: ${fecha(x.abre)}`
                      : x.cierre
                        ? `${x.cierre > new Date() ? "Cierra" : "Cerró"}: ${fecha(x.cierre)}`
                        : "Sin fecha de cierre"}
                  </span>
                </span>
                <span className="text-xs text-right text-[#C9A86C]">
                  {x.estado}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {abierto && createPortal(vistaDe(abierto), document.body)}
    </section>
  );
}
