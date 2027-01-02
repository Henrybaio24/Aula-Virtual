import { estilos } from "../ui/Boton";
import { useEffect, useState } from "react";
import { collection, doc, getDoc, writeBatch } from "firebase/firestore";
import { Plus, Trash2, Save, Lock, LockOpen } from "lucide-react";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import PantallaCompleta from "../ui/PantallaCompleta";
import { boton, campo, fechaLocal, intentar } from "../ui/Comunes";
import {
  extras,
  iniciar,
  cargar,
  validar,
  exportar,
  EditorRespuesta,
} from "./tiposExtra";
import { aviso, confirmar as preguntar } from "../ui/Alertas";
import { useEscala } from "../notas/escala";
import { valorDe } from "./Cuestionario";
import { esquemaPrueba, validarConZod } from "../../utils/validaciones";

const tarjeta =
  "border border-[#C9A86C]/60 rounded-2xl p-5 bg-neutral-900 flex flex-col gap-3";

const tipos = {
  opcion: "Elegir una opción",
  vf: "Verdadero o falso",
  texto: "Respuesta escrita",
  ...extras,
};
const nueva = (tipo) => ({
  id: Math.random(),
  tipo,
  enunciado: "",
  puntos: 1,
  ...iniciar(tipo),
});

// Las manuales conservan su valor; las bloqueadas se reparten el resto
function repartir(preguntas, total) {
  const auto = preguntas.filter((p) => !p.manual);
  const fijo = preguntas
    .filter((p) => p.manual)
    .reduce((s, p) => s + Math.round(Number(p.puntos) * 100), 0);
  const resto = Math.round(total * 100) - fijo;
  const base = Math.floor(resto / auto.length);

  return preguntas.map((p) => {
    if (p.manual) return Number(p.puntos);
    const extra = p === auto[auto.length - 1] ? resto - base * auto.length : 0;
    return (base + extra) / 100;
  });
}

export default function CrearPrueba({
  claseId,
  prueba,
  diagnostico,
  alCerrar,
}) {
  const coleccion = diagnostico ? "diagnostico" : "pruebas";
  const { usuario } = useAuth();
  const [titulo, setTitulo] = useState(prueba?.titulo ?? "");
  const [minutos, setMinutos] = useState(prueba?.minutos ?? 20);
  const [preguntas, setPreguntas] = useState(prueba ? [] : [nueva("opcion")]);
  const [cierra, setCierra] = useState(
    prueba?.cierra ? fechaLocal(prueba.cierra.toDate()) : "",
  );
  const [abre, setAbre] = useState(
    prueba?.abre ? fechaLocal(prueba.abre.toDate()) : "",
  );
  const [guardando, setGuardando] = useState(false);
  const [cargada, setCargada] = useState(!prueba);
  const [categoria, setCategoria] = useState(prueba?.categoria ?? "Formativa");
  const [sobre, setSobre] = useState(prueba?.sobre ?? "");
  const [nuevaId, setNuevaId] = useState(null);
  const { escala } = useEscala();
  const total = diagnostico ? Number(sobre) || escala : escala;
  const valores = repartir(preguntas, total);
  const suma = Math.round(valores.reduce((a, b) => a + b, 0) * 100) / 100;

  // Baja hasta la pregunta recién creada y pone el cursor en ella
  useEffect(() => {
    const caja = document.getElementById(`pregunta-${nuevaId}`);
    caja?.scrollIntoView({ behavior: "smooth", block: "center" });
    caja?.querySelector("textarea")?.focus({ preventScroll: true });
  }, [nuevaId]);

  function agregar(tipo) {
    const p = nueva(tipo);
    setPreguntas((l) => [...l, p]);
    setNuevaId(p.id);
  }

  useEffect(() => {
    if (!prueba) return;
    intentar(async () => {
      const clave =
        (await getDoc(doc(db, coleccion, prueba.id, "privado", "clave"))).data()
          ?.respuestas ?? prueba.preguntas.map(() => "");
      setPreguntas(
        prueba.preguntas.map((p, i) => ({
          ...p,
          ...iniciar(p.tipo),
          opciones: p.opciones,
          ...cargar(p, clave[i]),
          id: Math.random(),
          // Pruebas antiguas con pesos distintos: conserva lo que valía cada una
          ...(p.manual === undefined &&
            prueba.preguntas.some((x) => x.puntos !== p.puntos) && {
              manual: i < prueba.preguntas.length - 1,
              puntos: valorDe(
                prueba.preguntas,
                p.puntos,
                Number(prueba.sobre) || escala,
              ),
            }),
        })),
      );
      setCargada(true);
    });
  }, [prueba?.id]);

  const cambiar = (id, cambios) =>
    setPreguntas((l) => l.map((p) => (p.id === id ? { ...p, ...cambios } : p)));
  const salir = async () =>
    (await preguntar("¿Salir sin guardar?")) && alCerrar();

  function quitarOpcion(p, i) {
    const correcta =
      p.correcta === i ? null : p.correcta > i ? p.correcta - 1 : p.correcta;
    cambiar(p.id, { opciones: p.opciones.filter((_, j) => j !== i), correcta });
  }

  function publicar(e) {
    e.preventDefault();
    const res = validarConZod(esquemaPrueba, {
      titulo,
      minutos,
      diagnostico: Boolean(diagnostico),
      categoria,
      abre,
      cierra,
      sobre: String(sobre ?? ""),
    });
    if (!res.ok) return aviso(res.error);

    if (!preguntas.length) return aviso("Agrega al menos una pregunta");
    for (const [i, p] of preguntas.entries()) {
      if (!(valores[i] > 0))
        return aviso(`Pregunta ${i + 1}: el valor debe ser mayor que 0`);
      const error = validar(p);
      if (error) return aviso(`Pregunta ${i + 1}: ${error}`);
    }
    if (suma !== total)
      return aviso(`Las preguntas suman ${suma} y deben sumar ${total}`);

    setGuardando(true);
    intentar(async () => {
      const ref = diagnostico
        ? doc(db, "diagnostico", "actual")
        : prueba
          ? doc(db, "pruebas", prueba.id)
          : doc(collection(db, "pruebas"));
      const partes = preguntas.map(exportar);
      const datos = {
        titulo: res.datos.titulo,
        ...(!diagnostico && {
          categoria,
          abre: new Date(abre),
          cierra: new Date(cierra),
        }),
        minutos: res.datos.minutos,
        ...(diagnostico && { sobre: total }),
        preguntas: preguntas.map((p, i) => ({
          tipo: p.tipo,
          enunciado: p.enunciado.trim(),
          puntos: valores[i],
          manual: Boolean(p.manual),
          ...partes[i].datos,
        })),
      };
      const clave = { respuestas: partes.map((x) => x.clave) };

      // La prueba se crea primero porque la regla de la clave depende de ella
      const lote = writeBatch(db);
      if (diagnostico)
        lote.set(ref, { ...datos, abierto: prueba?.abierto ?? false });
      else if (prueba) lote.update(ref, datos);
      else
        lote.set(ref, {
          ...datos,
          claseId,
          nivelId: usuario.nivelId,
          profesorId: usuario.correo,
        });
      await lote.commit();
      const loteClave = writeBatch(db);
      loteClave.set(doc(db, coleccion, ref.id, "privado", "clave"), clave);
      await loteClave.commit();
      alCerrar();
    }).finally(() => setGuardando(false));
  }

  if (!cargada)
    return (
      <PantallaCompleta alVolver={alCerrar}>
        <p>Cargando...</p>
      </PantallaCompleta>
    );

  return (
    <PantallaCompleta
      ancho="max-w-6xl"
      volver="Volver sin guardar"
      alVolver={salir}
    >
      <form
        onSubmit={publicar}
        noValidate
        className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_20rem] items-start gap-4 text-left"
      >
        {/* MENÚ: a la derecha y fijo en pantallas grandes */}
        <aside
          className={`${tarjeta} lg:order-2 lg:sticky lg:top-4 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto`}
        >
          <h2 className="text-xl font-bold">
            {prueba ? "Editar prueba" : "Nueva prueba"}
          </h2>

          <label className="flex flex-col gap-1 text-sm">
            Nombre de la prueba
            <input
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ej: Prueba de variables"
              className={campo}
            />
          </label>
          {diagnostico && (
            <label className="flex flex-col gap-1 text-sm">
              Calificar sobre
              <input
                type="number"
                value={sobre}
                onChange={(e) => setSobre(e.target.value)}
                placeholder={`Por defecto: ${escala}`}
                className={campo}
              />
            </label>
          )}
          {!diagnostico && (
            <>
              <label className="flex flex-col gap-1 text-sm">
                ¿Para qué cuenta?
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  className={campo}
                >
                  <option value="Formativa">Formativa (prueba de clase)</option>
                  <option value="Sumativa">Sumativa (examen)</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Se abre
                <input
                  type="datetime-local"
                  value={abre}
                  onChange={(e) => setAbre(e.target.value)}
                  className={campo}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Se cierra
                <input
                  type="datetime-local"
                  value={cierra}
                  onChange={(e) => setCierra(e.target.value)}
                  className={campo}
                />
              </label>
            </>
          )}
          <label className="flex flex-col gap-1 text-sm">
            Minutos para resolverla
            <input
              type="number"
              value={minutos}
              onChange={(e) => setMinutos(e.target.value)}
              className={campo}
            />
          </label>
          {!diagnostico && (
            <p className="text-xs opacity-70">
              A la hora de cierre la prueba se envía sola.
            </p>
          )}

          <div className="flex flex-col gap-2 border-t border-white/10 pt-3">
            <p className="text-sm font-bold">Agregar pregunta</p>
            {Object.entries(tipos).map(([tipo, nombre]) => (
              <button
                key={tipo}
                type="button"
                onClick={() => agregar(tipo)}
                className="flex items-center gap-2 border border-[#C9A86C]/60 rounded-lg px-4 py-2 text-sm cursor-pointer hover:bg-white/5"
              >
                <Plus size={16} /> {nombre}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 border-t border-white/10 pt-3">
            <p className="text-sm opacity-70">
              {preguntas.length} preguntas · suman {suma} de {total}
            </p>
            <button
              disabled={guardando}
              className={`${boton} font-bold disabled:opacity-50`}
            >
              <Save size={16} />
              {guardando
                ? "Guardando..."
                : prueba
                  ? "Guardar cambios"
                  : "Publicar prueba"}
            </button>
          </div>
        </aside>

        {/* PREGUNTAS: a la izquierda */}
        <div className="lg:order-1 flex flex-col gap-4 min-w-0">
          {preguntas.length === 0 && (
            <p className="text-center opacity-70 py-10 border border-dashed border-[#C9A86C]/60 rounded-2xl">
              Agrega una pregunta desde el menú.
            </p>
          )}

          {preguntas.map((p, n) => (
            <section key={p.id} id={`pregunta-${p.id}`} className={tarjeta}>
              <div className="flex justify-between items-center gap-3">
                <h3 className="font-bold text-[#22C55E]">
                  Pregunta {n + 1} · {tipos[p.tipo]}
                </h3>
                <div className="flex items-center gap-3">
                  <label className="text-sm flex items-center gap-2">
                    Vale
                    <input
                      type="number"
                      step="any"
                      value={p.manual ? p.puntos : valores[n]}
                      readOnly={!p.manual}
                      onChange={(e) =>
                        cambiar(p.id, { puntos: e.target.value })
                      }
                      className={`bg-neutral-800 px-2 py-1 rounded w-20 ${p.manual ? "" : "opacity-60"}`}
                    />
                  </label>
                  <button
                    type="button"
                    aria-label={
                      p.manual ? "Volver a automático" : "Cambiar manualmente"
                    }
                    title={
                      p.manual ? "Volver a automático" : "Cambiar manualmente"
                    }
                    onClick={() =>
                      cambiar(p.id, { manual: !p.manual, puntos: valores[n] })
                    }
                    className="cursor-pointer"
                  >
                    {p.manual ? <LockOpen size={18} /> : <Lock size={18} />}
                  </button>
                  <button
                    type="button"
                    aria-label="Eliminar pregunta"
                    onClick={() =>
                      setPreguntas(preguntas.filter((x) => x.id !== p.id))
                    }
                    className={estilos({ color: "rojo", tamano: "chico" })}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
              <textarea
                value={p.enunciado}
                onChange={(e) => cambiar(p.id, { enunciado: e.target.value })}
                rows="2"
                placeholder="Escribe la pregunta"
                className={campo}
              />

              {extras[p.tipo] ? (
                <EditorRespuesta p={p} cambiar={cambiar} />
              ) : p.tipo === "texto" ? (
                <p className="text-sm opacity-70">
                  El estudiante escribirá su respuesta y tú la calificarás.
                </p>
              ) : (
                <>
                  <p className="text-sm opacity-70">
                    Marca el círculo de la respuesta correcta:
                  </p>
                  {p.opciones.map((o, i) => (
                    <div
                      key={i}
                      className={`flex items-center gap-3 rounded-lg p-1 ${p.correcta === i ? "bg-[#0F5A3A]" : ""}`}
                    >
                      <input
                        type="radio"
                        name={`c${p.id}`}
                        checked={p.correcta === i}
                        onChange={() => cambiar(p.id, { correcta: i })}
                        aria-label={`Correcta: opción ${i + 1}`}
                        className="size-5 ml-2 shrink-0 accent-[#22C55E] cursor-pointer"
                      />
                      <input
                        value={o}
                        readOnly={p.tipo === "vf"}
                        placeholder={`Opción ${i + 1}`}
                        className={campo}
                        onChange={(e) =>
                          cambiar(p.id, {
                            opciones: p.opciones.map((x, j) =>
                              j === i ? e.target.value : x,
                            ),
                          })
                        }
                      />
                      {p.tipo === "opcion" && p.opciones.length > 2 && (
                        <button
                          type="button"
                          aria-label="Quitar opción"
                          onClick={() => quitarOpcion(p, i)}
                          className={estilos({
                            color: "rojo",
                            tamano: "chico",
                          })}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                  {p.tipo === "opcion" && (
                    <button
                      type="button"
                      onClick={() =>
                        cambiar(p.id, { opciones: [...p.opciones, ""] })
                      }
                      className={`${estilos({ color: "azul", tamano: "chico" })} self-start`}
                    >
                      <Plus size={14} />
                      Agregar otra opción
                    </button>
                  )}
                </>
              )}
            </section>
          ))}
        </div>
      </form>
    </PantallaCompleta>
  );
}
