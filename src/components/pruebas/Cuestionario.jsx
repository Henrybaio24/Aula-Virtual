import { useState } from "react";
import { ArrowLeft, ArrowRight, ListChecks, Send } from "lucide-react";
import { boton, campo } from "../ui/Comunes";
import { extras, ResponderExtra } from "./tiposExtra";

function estadoDe(p, valor = "") {
  if (!String(valor ?? "").trim()) return "blanco";
  if (["emparejar", "ordenar"].includes(p.tipo)) {
    const partes = valor.split(" | ").filter(Boolean);
    if (partes.length < p.opciones.length) return "incompleta";
  }
  return "lista";
}

const nombres = {
  lista: "Respondida",
  incompleta: "Incompleta",
  blanco: "En blanco",
};
const secundario =
  "inline-flex items-center gap-2 rounded-full border border-[#C9A86C] px-4 py-2 cursor-pointer disabled:opacity-40";

// Mezcla al azar (Fisher-Yates) sin modificar la lista original
function mezclar(lista) {
  const m = [...lista];
  for (let i = m.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [m[i], m[j]] = [m[j], m[i]];
  }
  return m;
}

// Lo que vale de verdad una pregunta dentro de la nota total
export function valorDe(preguntas, puntos, total) {
  const suma = preguntas.reduce((s, x) => s + Number(x.puntos), 0);
  if (!total || !suma) return Number(puntos);
  return Math.round((Number(puntos) * total * 100) / suma) / 100;
}
export default function Cuestionario({
  preguntas,
  total,
  respuestas,
  responder,
  alEnviar,
  bloqueado = false,
  aviso,
}) {
  const [actual, setActual] = useState(0);
  const [resumen, setResumen] = useState(false);
  // El orden solo cambia en pantalla: cada respuesta se guarda en su índice original
  const [orden] = useState(() => mezclar(preguntas.map((_, i) => i)));
  // Solo "opcion": en los demás tipos el orden de las opciones se respeta
  const [opciones] = useState(() =>
    preguntas.map((x) =>
      x.tipo === "opcion" ? mezclar(x.opciones) : x.opciones,
    ),
  );
  const indice = orden[actual];
  const p = preguntas[indice];
  const valor = respuestas[indice] ?? "";
  const estados = orden.map((i) => estadoDe(preguntas[i], respuestas[i]));
  const listas = estados.filter((e) => e === "lista").length;
  const ir = (i) => {
    setActual(i);
    setResumen(false);
  };

  return (
    <div className="w-full flex flex-col gap-4 text-left">
      <nav aria-label="Preguntas" className="flex flex-wrap gap-2">
        {estados.map((e, i) => (
          <button
            key={i}
            type="button"
            onClick={() => ir(i)}
            title={nombres[e]}
            className={`size-10 rounded-full border font-bold cursor-pointer ${
              e === "lista"
                ? "bg-[#0F5A3A] border-[#22C55E] line-through"
                : e === "incompleta"
                  ? "border-[#C9A86C] text-[#C9A86C]"
                  : "border-neutral-600"
            } ${!resumen && i === actual ? "ring-2 ring-[#00B8FF]" : ""}`}
          >
            {i + 1}
          </button>
        ))}
      </nav>

      {aviso}

      {resumen ? (
        <section className="rounded-2xl border border-[#C9A86C]/60 bg-neutral-900 p-5 flex flex-col gap-3">
          <h3 className="text-xl font-bold">Antes de entregar</h3>
          <p className="text-sm">
            {listas} de {preguntas.length} respondidas. Toca una pregunta para
            revisarla.
          </p>
          <ul className="flex flex-col gap-2">
            {estados.map((e, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => ir(i)}
                  className="w-full flex justify-between gap-3 rounded-lg bg-[#121212] p-3 cursor-pointer border border-transparent hover:border-[#00B8FF]"
                >
                  <span>Pregunta {i + 1}</span>
                  <span
                    className={`font-bold ${e === "lista" ? "text-[#22C55E]" : e === "incompleta" ? "text-[#C9A86C]" : "text-red-400"}`}
                  >
                    {nombres[e]}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap justify-between gap-3">
            <button
              type="button"
              onClick={() => ir(actual)}
              className={secundario}
            >
              <ArrowLeft size={16} /> Volver a contestar
            </button>
            <button
              type="button"
              onClick={alEnviar}
              disabled={bloqueado}
              className={`${boton} inline-flex items-center gap-2 font-bold disabled:opacity-50`}
            >
              <Send size={16} /> Entregar
            </button>
          </div>
        </section>
      ) : (
        <>
          <section className="rounded-2xl border border-[#C9A86C]/60 bg-neutral-900 p-5 flex flex-col gap-3">
            <div className="flex justify-between gap-3 text-sm">
              <span className="text-[#22C55E] font-bold">
                Pregunta {actual + 1} de {preguntas.length}
              </span>
              <span className="text-[#C9A86C] font-bold whitespace-nowrap">
                Vale {valorDe(preguntas, p.puntos, total)} pts
              </span>
            </div>
            <h3 className="text-lg font-bold break-words">{p.enunciado}</h3>

            {extras[p.tipo] ? (
              <ResponderExtra
                key={indice}
                p={p}
                valor={valor}
                alCambiar={(v) => responder(indice, v)}
              />
            ) : p.tipo === "texto" ? (
              <textarea
                key={indice}
                rows="6"
                value={valor}
                onChange={(e) => responder(indice, e.target.value)}
                placeholder="Escribe tu respuesta"
                className={campo}
              />
            ) : (
              opciones[indice].map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => responder(indice, o)}
                  aria-pressed={valor === o}
                  className={`text-left rounded-xl border p-3 cursor-pointer ${valor === o ? "bg-[#22C55E] text-[#121212] border-[#22C55E] font-bold" : "border-neutral-700 hover:border-[#00B8FF]"}`}
                >
                  {o}
                </button>
              ))
            )}
          </section>

          <div className="flex flex-wrap justify-between gap-3">
            <button
              type="button"
              onClick={() => ir(actual - 1)}
              disabled={actual === 0}
              className={secundario}
            >
              <ArrowLeft size={16} /> Anterior
            </button>
            {actual < preguntas.length - 1 && (
              <button
                type="button"
                onClick={() => ir(actual + 1)}
                className={secundario}
              >
                Siguiente <ArrowRight size={16} />
              </button>
            )}
            <button
              type="button"
              onClick={() => setResumen(true)}
              className={`${boton} inline-flex items-center gap-2 font-bold`}
            >
              <ListChecks size={16} /> Revisar y entregar
            </button>
          </div>
        </>
      )}
    </div>
  );
}
