import { useEffect, useRef, useState } from "react";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { boton, campo, datosDe } from "../components/ui/Comunes";
import { extras, ResponderExtra } from "../components/pruebas/tiposExtra";
import { confirmar as preguntar } from "../components/ui/Alertas";
import { exito } from "../components/ui/Alertas";

const CLAVE = "diagnostico"; // avance guardado en este equipo
const leer = () => {
  try {
    return JSON.parse(localStorage.getItem(CLAVE));
  } catch {
    return null;
  }
};
const caja =
  "border border-[#C9A86C]/60 rounded-2xl p-5 bg-neutral-900 flex flex-col gap-3";

export default function DiagnosticoPublico() {
  const [prueba, setPrueba] = useState(undefined); // undefined = cargando
  const [listas, setListas] = useState({ cursos: [], paralelos: [] });
  const [avance, setAvance] = useState(leer); // { datos, inicio, respuestas }
  const [ahora, setAhora] = useState(Date.now());
  const [terminado, setTerminado] = useState(false);
  const [error, setError] = useState("");
  const enviando = useRef(false);

  useEffect(() => {
    getDoc(doc(db, "diagnostico", "actual"))
      .then((s) => setPrueba(s.data() ?? null))
      .catch(() => setPrueba(null)); // cerrado
    ["cursos", "paralelos"].forEach((n) =>
      getDocs(collection(db, n)).then((s) =>
        setListas((l) => ({
          ...l,
          [n]: s.docs
            .map((d) => d.data().nombre)
            .sort((a, b) => a.localeCompare(b, "es", { numeric: true })),
        })),
      ),
    );
    const reloj = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(reloj);
  }, []);

  useEffect(() => {
    if (avance) localStorage.setItem(CLAVE, JSON.stringify(avance));
  }, [avance]);

  const resta =
    prueba && avance
      ? Math.max(avance.inicio + prueba.minutos * 60000 - ahora, 0)
      : null;

  async function enviar() {
    if (enviando.current) return;
    enviando.current = true;
    setError("");
    try {
      await addDoc(collection(db, "aspirantes"), {
        ...avance.datos,
        respuestas: prueba.preguntas.map((p, i) => {
          const r = avance.respuestas[i] ?? "";
          return p.tipo === "numerica" && r !== "" ? String(Number(r)) : r;
        }),
        fecha: serverTimestamp(),
      });
exito("Enviado correctamente");
      localStorage.removeItem(CLAVE);
      setAvance(null);
      setTerminado(true);
    } catch (e) {
      enviando.current = false;
      setError("No se pudo enviar. Avisa a tu docente. " + e.message);
    }
  }

  useEffect(() => {
    if (resta === 0) enviar();
  }, [resta]);

  function comenzar(e) {
    e.preventDefault();
    const d = datosDe(e);
    d.nombre = d.nombre.trim();
    enviando.current = false;
    setTerminado(false);
    setAvance({ datos: d, inicio: Date.now(), respuestas: [] });
  }

  const responder = (i, valor) =>
    setAvance((a) => {
      const respuestas = prueba.preguntas.map((_, j) => a.respuestas[j] ?? "");
      respuestas[i] = valor;
      return { ...a, respuestas };
    });

  const aviso = (texto) => (
    <main className="min-h-dvh flex items-center justify-center p-4 text-center">
      <p className="text-xl font-bold">{texto}</p>
    </main>
  );

  if (prueba === undefined) return aviso("Cargando...");
  if (terminado)
    return aviso(
      "¡Listo! Tu diagnóstico fue enviado. Tu docente te avisará tu nivel.",
    );
  if (prueba === null) return aviso("El diagnóstico está cerrado.");

  if (!avance)
    return (
      <main className="min-h-dvh flex items-center justify-center p-4">
        <form onSubmit={comenzar} className={`${caja} w-full max-w-md`}>
          <h1 className="text-2xl font-bold text-center">{prueba.titulo}</h1>
          <p className="text-center text-sm opacity-70">
            {prueba.preguntas.length} preguntas · {prueba.minutos} minutos
          </p>
          <input
            name="nombre"
            required
            maxLength={80}
            placeholder="Apellidos y nombres"
            className={campo}
          />
          {[
            ["curso", listas.cursos, "Elige tu curso"],
            ["paralelo", listas.paralelos, "Elige tu paralelo"],
          ].map(([name, opciones, texto]) => (
            <select key={name} name={name} required className={campo}>
              <option value="">{texto}</option>
              {opciones.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          ))}
          <button className={boton}>Comenzar</button>
        </form>
      </main>
    );

  return (
    <main className="min-h-dvh w-full max-w-3xl mx-auto p-4 flex flex-col gap-4">
      <header className="sticky top-0 bg-[#0F5A3A] rounded-2xl p-4 flex justify-between items-center gap-3">
        <p className="font-bold">{avance.datos.nombre}</p>
        <p className="text-3xl font-bold">
          {Math.floor(resta / 60000)}:
          {String(Math.floor(resta / 1000) % 60).padStart(2, "0")}
        </p>
      </header>

      {prueba.preguntas.map((p, i) => {
        const valor = avance.respuestas[i] ?? "";
        return (
          <section key={i} className={caja}>
            <h3 className="font-bold">
              {i + 1}. {p.enunciado}
            </h3>
            {extras[p.tipo] ? (
              <ResponderExtra
                p={p}
                valor={valor}
                alCambiar={(v) => responder(i, v)}
              />
            ) : p.tipo === "texto" ? (
              <textarea
                rows="4"
                value={valor}
                onChange={(e) => responder(i, e.target.value)}
                placeholder="Escribe tu respuesta"
                className={campo}
              />
            ) : (
              p.opciones.map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => responder(i, o)}
                  className={`text-left rounded-xl border p-3 cursor-pointer ${valor === o ? "bg-[#22C55E] text-[#121212] border-[#22C55E] font-bold" : "border-neutral-700"}`}
                >
                  {o}
                </button>
              ))
            )}
          </section>
        );
      })}

      {error && (
        <p role="alert" className="text-red-400">
          {error}
        </p>
      )}
      <button
        onClick={async () => (await preguntar("¿Enviar el diagnóstico?")) && enviar()}
        className={`${boton} text-lg font-bold`}
      >
        Enviar
      </button>
    </main>
  );
}
