import { useState } from "react";
import { Check, X, Save } from "lucide-react";
import PantallaCompleta from "../ui/PantallaCompleta";
import { boton, campo } from "../ui/Comunes";
import { useEscala } from "../notas/escala";

import { extras } from "./tiposExtra";
import { valorDe } from "./Cuestionario";
import { aviso } from "../ui/Alertas";

const esManual = (p) => ["texto", "codigo"].includes(p.tipo);

export const calcularNota = (preguntas, puntos) => {
  const total = preguntas.reduce((s, p) => s + p.puntos, 0);
  const obtenido = puntos.reduce((s, n) => s + Number(n || 0), 0);
  return Math.round((obtenido / total) * 1000) / 100;
};

function Cabecera({ titulo, subtitulo, nota, prueba }) {
  const { escala, convertir } = useEscala();
  const total =
    prueba?.id === "actual"
      ? prueba.sobre || prueba.preguntas.reduce((s, p) => s + p.puntos, 0)
      : null;

  return (
    <header className="rounded-2xl p-6 bg-gradient-to-br from-[#0F5A3A] to-neutral-900 border border-[#C9A86C] flex justify-between items-center gap-4">
      <div>
        <h2 className="text-2xl font-bold">{titulo}</h2>
        <p className="text-sm">{subtitulo}</p>
      </div>
      <p className="text-4xl font-bold">
        {total ? Math.round(nota * total * 10) / 100 : convertir(nota)}
        <span className="text-base">/{total ?? escala}</span>
      </p>
    </header>
  );
}

// Muestra la respuesta de los tipos nuevos
function RespuestaExtra({ pregunta, texto }) {
  if (!texto) return <p>(sin respuesta)</p>;
  if (pregunta.tipo === "codigo")
    return <pre className="whitespace-pre-wrap font-mono text-xs">{texto}</pre>;
  const partes = texto.split(" | ");

  if (pregunta.tipo === "emparejar")
    return pregunta.opciones.map((o, i) => (
      <p key={o}>
        {o} → {partes[i] || "(sin pareja)"}
      </p>
    ));

  return partes.map((x, i) => (
    <p key={i}>
      {pregunta.tipo === "ordenar" ? `${i + 1}. ` : "• "}
      {x}
    </p>
  ));
}

// Una pregunta con lo que respondió el estudiante
function Pregunta({
  numero,
  pregunta,
  respuesta,
  correcta,
  puntos,
  children,
  prueba,
}) {
  const completo = Number(puntos) === pregunta.puntos;
  const borde =
    puntos === ""
      ? "border-[#C9A86C]"
      : completo
        ? "border-[#22C55E]"
        : Number(puntos) > 0
          ? "border-[#C9A86C]"
          : "border-red-500";

  const { escala } = useEscala();
  const total = prueba.id === "actual" ? prueba.sobre : escala;
  const ver = (n) => valorDe(prueba.preguntas, n, total);

  return (
    <section
      className={`rounded-2xl p-5 bg-neutral-900 border-l-8 border ${borde} flex flex-col gap-2`}
    >
      <div className="flex justify-between gap-3">
        <h3 className="font-bold">
          {numero}. {pregunta.enunciado}
        </h3>
        <span className="text-sm whitespace-nowrap">
          {puntos === "" ? "?" : ver(puntos)} / {ver(pregunta.puntos)} pts
        </span>
      </div>

      {extras[pregunta.tipo] ? (
        <div className="flex flex-col gap-2">
          <div className="bg-[#121212] rounded-lg p-3 break-words">
            <p className="text-xs opacity-70">Respuesta del estudiante</p>
            <RespuestaExtra pregunta={pregunta} texto={respuesta} />
          </div>
          {correcta && (
            <div className="rounded-lg border border-[#22C55E] p-3 break-words">
              <p className="text-xs text-[#22C55E]">Respuesta correcta</p>
              <RespuestaExtra pregunta={pregunta} texto={correcta} />
            </div>
          )}
        </div>
      ) : pregunta.tipo === "texto" ? (
        <p className="bg-[#121212] rounded-lg p-3 whitespace-pre-line break-words">
          {respuesta || "(sin respuesta)"}
        </p>
      ) : (
        <>
          {pregunta.opciones.map((o) => {
            const elegida = respuesta === o;
            const buena = correcta === o || (elegida && completo);
            const estilo = buena
              ? "border-[#22C55E] bg-[#22C55E]/15"
              : elegida
                ? "border-red-500 bg-red-500/15"
                : "border-neutral-700";
            return (
              <div
                key={o}
                className={`flex justify-between items-center gap-2 rounded-xl border p-3 ${estilo}`}
              >
                <span>{o}</span>
                <span className="flex items-center gap-1 text-xs whitespace-nowrap">
                  {elegida && "Respuesta marcada"}
                  {buena ? (
                    <Check size={18} className="text-[#22C55E]" />
                  ) : (
                    elegida && <X size={18} className="text-red-400" />
                  )}
                </span>
              </div>
            );
          })}
          {!respuesta && <p className="text-sm text-red-400">Sin respuesta</p>}
        </>
      )}
      {children}
    </section>
  );
}

export function RevisionProfesor({
  prueba,
  resultado,
  clave,
  alGuardar,
  alVolver,
}) {
  const [puntos, setPuntos] = useState(() =>
    prueba.preguntas.map(
      (p, i) =>
        resultado.puntos?.[i] ??
        (esManual(p)
          ? ""
          : resultado.respuestas[i] === clave[i]
            ? p.puntos
            : 0),
    ),
  );
  const [comentario, setComentario] = useState(resultado.comentario ?? "");

  function guardar(e) {
    e.preventDefault();
    for (const [i, p] of prueba.preguntas.entries()) {
      const n = Number(puntos[i]);
      if (esManual(p) && (puntos[i] === "" || !(n >= 0 && n <= p.puntos)))
        return aviso(`Pregunta ${i + 1}: pon un valor entre 0 y ${p.puntos}`);
    }
    alGuardar(resultado, puntos.map(Number), comentario);
  }

  return (
    <PantallaCompleta volver="Volver a los resultados" alVolver={alVolver}>
      <Cabecera
        titulo={resultado.nombreEstudiante}
        subtitulo={prueba.titulo}
        prueba={prueba}
        nota={calcularNota(prueba.preguntas, puntos)}
      />
      <form onSubmit={guardar} noValidate className="flex flex-col gap-4">
        {prueba.preguntas.map((p, i) => (
          <Pregunta
            key={i}
            numero={i + 1}
            pregunta={p}
            respuesta={resultado.respuestas[i]}
            correcta={clave[i]}
            puntos={puntos[i]}
            prueba={prueba}
          >
            {esManual(p) && (
              <label className="flex items-center gap-2 text-sm">
                Puntos que le das
                <input
                  type="number"
                  min="0"
                  max={p.puntos}
                  step="0.01"
                  required
                  value={puntos[i]}
                  onChange={(e) =>
                    setPuntos(
                      puntos.map((n, j) => (j === i ? e.target.value : n)),
                    )
                  }
                  className="bg-neutral-800 p-2 rounded w-24"
                />
                de {p.puntos}
              </label>
            )}
          </Pregunta>
        ))}
        <textarea
          rows="3"
          value={comentario}
          onChange={(e) => setComentario(e.target.value)}
          placeholder="Comentario para el estudiante (opcional)"
          className={campo}
        />
        <button className={`${boton} text-lg font-bold`}>
          <Save size={16} /> Guardar nota
        </button>
      </form>
    </PantallaCompleta>
  );
}

export function RevisionEstudiante({ prueba, resultado, volver, alVolver }) {
  return (
    <PantallaCompleta volver={volver} alVolver={alVolver}>
      <Cabecera
        titulo={prueba.titulo}
        subtitulo="Revisión de tu prueba"
        nota={resultado.nota}
        prueba={prueba}
      />
      {resultado.comentario && (
        <p className="border border-[#00B8FF] rounded-xl p-4">
          Comentario de tu profesor: {resultado.comentario}
        </p>
      )}
      {!resultado.puntos ? (
        <p>
          El detalle todavía no está disponible. Pide a tu profesor que vuelva a
          guardar la nota.
        </p>
      ) : (
        prueba.preguntas.map((p, i) => (
          <Pregunta
            key={i}
            numero={i + 1}
            pregunta={p}
            respuesta={resultado.respuestas[i]}
            correcta={resultado.correctas?.[i]}
            puntos={resultado.puntos[i]}
            prueba={prueba}
          />
        ))
      )}
    </PantallaCompleta>
  );
}
