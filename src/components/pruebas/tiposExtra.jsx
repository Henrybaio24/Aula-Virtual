import { estilos } from "../ui/Boton";
import { Plus, X } from "lucide-react";
import { campo } from "../ui/Comunes";

export const extras = {
  multiple: "Selección múltiple",
  numerica: "Respuesta numérica",
  emparejar: "Emparejar",
  ordenar: "Ordenar",
  codigo: "Código",
};

const SEP = " | ";
const limpiar = (lista) => lista.map((x) => x.trim());
const mezclar = (lista) => {
  const m = [...lista].sort(() => Math.random() - 0.5);
  return m.join() === lista.join() ? [...m.slice(1), m[0]] : m;
};

export function iniciar(tipo) {
  const opciones =
    tipo === "vf"
      ? ["Verdadero", "Falso"]
      : ["texto", "numerica", "codigo"].includes(tipo)
        ? []
        : ["", ""];
  return {
    opciones,
    correcta: null,
    correctas: [],
    parejas: ["", ""],
    valor: "",
  };
}

// Al editar una prueba ya guardada
export function cargar(p, clave) {
  const partes = clave.split(SEP);
  if (p.tipo === "multiple")
    return {
      correctas: p.opciones.flatMap((o, i) => (partes.includes(o) ? [i] : [])),
    };
  if (p.tipo === "numerica") return { valor: clave };
  if (p.tipo === "codigo") return { valor: p.codigo ?? "" };
  if (p.tipo === "emparejar") return { parejas: partes };
  if (p.tipo === "ordenar") return { opciones: partes };
  return { correcta: p.tipo === "texto" ? null : p.opciones.indexOf(clave) };
}

export function validar(p) {
  const listas = [p.opciones, p.tipo === "emparejar" ? p.parejas : []];
  for (const lista of listas.map(limpiar)) {
    if (lista.some((x) => !x)) return "hay campos vacíos";
    if (lista.some((x) => x.includes("|"))) return "no uses el símbolo |";
    if (new Set(lista).size !== lista.length) return "hay opciones repetidas";
  }
  if (["opcion", "vf"].includes(p.tipo) && p.correcta === null)
    return "marca la respuesta correcta";
  if (p.tipo === "multiple" && !p.correctas.length)
    return "marca al menos una respuesta correcta";
  if (p.tipo === "numerica" && p.valor === "") return "escribe el número";
  return null;
}

// Separa lo que ve el estudiante de la respuesta correcta
export function exportar(p) {
  const opciones = limpiar(p.opciones);
  if (p.tipo === "multiple")
    return {
      datos: { opciones },
      clave: opciones.filter((_, i) => p.correctas.includes(i)).join(SEP),
    };
  if (p.tipo === "numerica")
    return { datos: { opciones }, clave: String(Number(p.valor)) };
  if (p.tipo === "codigo")
    return {
      datos: { opciones, ...(p.valor?.trim() && { codigo: p.valor }) },
      clave: "",
    };
  if (p.tipo === "emparejar") {
    const parejas = limpiar(p.parejas);
    return {
      datos: { opciones, parejas: mezclar(parejas) },
      clave: parejas.join(SEP),
    };
  }
  if (p.tipo === "ordenar")
    return {
      datos: { opciones: mezclar(opciones) },
      clave: opciones.join(SEP),
    };
  return {
    datos: { opciones },
    clave: p.tipo === "texto" ? "" : opciones[p.correcta],
  };
}

export function EditorRespuesta({ p, cambiar }) {
  if (p.tipo === "numerica")
    return (
      <input
        type="number"
        step="any"
        value={p.valor}
        onChange={(e) => cambiar(p.id, { valor: e.target.value })}
        placeholder="Respuesta correcta"
        className={campo}
      />
    );

  if (p.tipo === "codigo")
    return (
      <div className="flex flex-col gap-2">
        <p className="text-sm opacity-70">
          El estudiante verá un editor de código para escribir o pegar su
          respuesta (y tú la calificarás).
        </p>
        <textarea
          value={p.valor}
          onChange={(e) => cambiar(p.id, { valor: e.target.value })}
          rows="4"
          spellCheck={false}
          placeholder="Código de ejemplo o guía (opcional, el estudiante podrá copiarlo)"
          className={`${campo} font-mono text-xs bg-black/50`}
        />
      </div>
    );

  const poner = (lista, i, v) => lista.map((x, j) => (j === i ? v : x));
  const quitar = (i) =>
    cambiar(p.id, {
      opciones: p.opciones.filter((_, j) => j !== i),
      parejas: p.parejas.filter((_, j) => j !== i),
      correctas: p.correctas
        .filter((c) => c !== i)
        .map((c) => (c > i ? c - 1 : c)),
    });
  const ayuda = {
    multiple: "Marca todas las respuestas correctas:",
    emparejar: "Escribe cada concepto con su pareja:",
    ordenar: "Escribe los pasos en el orden correcto:",
  };

  return (
    <>
      <p className="text-sm opacity-70">{ayuda[p.tipo]}</p>
      {p.opciones.map((o, i) => (
        <div key={i} className="flex items-center gap-3">
          {p.tipo === "multiple" && (
            <input
              type="checkbox"
              checked={p.correctas.includes(i)}
              onChange={() =>
                cambiar(p.id, {
                  correctas: p.correctas.includes(i)
                    ? p.correctas.filter((c) => c !== i)
                    : [...p.correctas, i],
                })
              }
              className="size-5 shrink-0 accent-[#22C55E]"
            />
          )}
          <input
            value={o}
            onChange={(e) =>
              cambiar(p.id, { opciones: poner(p.opciones, i, e.target.value) })
            }
            placeholder={`Elemento ${i + 1}`}
            className={campo}
          />
          {p.tipo === "emparejar" && (
            <input
              value={p.parejas[i] ?? ""}
              onChange={(e) =>
                cambiar(p.id, { parejas: poner(p.parejas, i, e.target.value) })
              }
              placeholder="Su pareja"
              className={campo}
            />
          )}
          {p.opciones.length > 2 && (
            <button
              type="button"
              onClick={() => quitar(i)}
              className={estilos({ color: "rojo", tamano: "chico" })}
            >
              <X size={14} />
            </button>
          )}
        </div>
      ))}
      <button
        type="button"
        onClick={() =>
          cambiar(p.id, {
            opciones: [...p.opciones, ""],
            parejas: [...p.parejas, ""],
          })
        }
        className={`${estilos({ color: "azul", tamano: "chico" })} self-start`}
      >
        <Plus size={14} />
        Agregar otro
      </button>
    </>
  );
}

export function ResponderExtra({ p, valor, alCambiar }) {
  const elegidas = valor ? valor.split(SEP) : [];
  const caja = "text-left rounded-xl border p-3 cursor-pointer";

  if (p.tipo === "codigo") {
    const copiar = () => navigator.clipboard?.writeText(p.codigo);
    return (
      <div className="flex flex-col gap-3">
        {p.codigo && (
          <div className="relative rounded-xl border border-neutral-700 bg-black/60 p-3">
            <button
              type="button"
              onClick={copiar}
              className={`${estilos({ color: "caqui", tamano: "chico" })} absolute top-2 right-2`}
            >
              Copiar
            </button>
            <pre className="overflow-x-auto pr-20 font-mono text-xs text-emerald-300">
              <code>{p.codigo}</code>
            </pre>
          </div>
        )}
        <textarea
          value={valor}
          onChange={(e) => alCambiar(e.target.value)}
          rows="6"
          spellCheck={false}
          placeholder="Escribe o pega tu código aquí..."
          className={`${campo} font-mono text-xs bg-black/50`}
        />
      </div>
    );
  }
  if (p.tipo === "numerica")
    return (
      <input
        type="number"
        step="any"
        value={valor}
        onChange={(e) => alCambiar(e.target.value)}
        onBlur={() => valor !== "" && alCambiar(String(Number(valor)))}
        placeholder="Escribe el número"
        className={campo}
      />
    );

  if (p.tipo === "emparejar")
    return p.opciones.map((o, i) => (
      <label key={o} className="grid grid-cols-2 items-center gap-3">
        <span>{o}</span>
        <select
          value={elegidas[i] ?? ""}
          onChange={(e) => {
            const nuevas = p.opciones.map((_, j) =>
              j === i ? e.target.value : (elegidas[j] ?? ""),
            );
            alCambiar(nuevas.some(Boolean) ? nuevas.join(SEP) : "");
          }}
          className={campo}
        >
          <option value="">Elige</option>
          {p.parejas.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
    ));

  const tocar = (o) => {
    const nuevas = elegidas.includes(o)
      ? elegidas.filter((x) => x !== o)
      : [...elegidas, o];
    const finales =
      p.tipo === "multiple"
        ? p.opciones.filter((x) => nuevas.includes(x))
        : nuevas;
    alCambiar(finales.join(SEP));
  };

  return (
    <>
      <p className="text-sm opacity-70">
        {p.tipo === "multiple"
          ? "Puedes marcar varias."
          : "Toca los elementos en el orden correcto."}
      </p>
      {p.opciones.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => tocar(o)}
          className={`${caja} ${elegidas.includes(o) ? "bg-[#22C55E] text-[#121212] border-[#22C55E] font-bold" : "border-neutral-700"}`}
        >
          {p.tipo === "ordenar" && elegidas.includes(o)
            ? `${elegidas.indexOf(o) + 1}. `
            : ""}
          {o}
        </button>
      ))}
    </>
  );
}
