import { Play } from "lucide-react";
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
import { exito } from "../components/ui/Alertas";
import Cuestionario from "../components/pruebas/Cuestionario";

import {
  esquemaDiagnosticoInicial,
  validarConZod,
} from "../utils/validaciones";

const CLAVE = "diagnostico";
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
  const [tieneCorreo, setTieneCorreo] = useState(false);
  const [correo, setCorreo] = useState("");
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
    const datos = datosDe(e);
    datos.correo = tieneCorreo ? correo.trim() : "";

    if (tieneCorreo && !datos.correo) {
      return setError(
        "Escribe tu correo de Gmail o apaga la perilla si no tienes uno.",
      );
    }

    const res = validarConZod(esquemaDiagnosticoInicial, datos);
    if (!res.ok) return setError(res.error);

    setError("");
    enviando.current = false;
    setTerminado(false);
    setAvance({ datos: res.datos, inicio: Date.now(), respuestas: [] });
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
        <form
          onSubmit={comenzar}
          noValidate
          className={`${caja} w-full max-w-md`}
        >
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

          <div className="flex flex-col gap-2 rounded-xl border border-[#C9A86C]/60 bg-[#121212] p-3">
            <p className="text-xs leading-relaxed opacity-85">
              <strong className="text-[#C9A86C]">Importante:</strong> si no
              tienes un correo de Gmail o no recuerdas tu clave,{" "}
              <strong>no te inventes uno</strong>. Activa la perilla solo si
              tienes tu Gmail listo para recibir tu código; de lo contrario,
              déjala apagada y tu docente te ayudará luego.
            </p>
            <label className="flex items-center gap-3 cursor-pointer select-none w-fit">
              <button
                type="button"
                role="switch"
                aria-checked={tieneCorreo}
                onClick={() => {
                  const nuevo = !tieneCorreo;
                  setTieneCorreo(nuevo);
                  if (!nuevo) setCorreo("");
                }}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                  tieneCorreo ? "bg-[#0F5A3A]" : "bg-neutral-600"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    tieneCorreo ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
              <span className="text-xs">
                {tieneCorreo
                  ? "Sí tengo correo de Gmail"
                  : "No tengo correo (activar para escribir)"}
              </span>
            </label>
            <input
              name="correo"
              type="email"
              maxLength={100}
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              disabled={!tieneCorreo}
              placeholder={
                tieneCorreo
                  ? "Tu correo de Gmail (ahí llegará tu código)"
                  : "Campo desactivado (activa la perilla si tienes Gmail)"
              }
              className={`${campo} disabled:opacity-40 disabled:cursor-not-allowed`}
            />
          </div>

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
          {error && (
            <p role="alert" className="text-red-400 text-sm text-center">
              {error}
            </p>
          )}
          <button className={boton}>
            <Play size={16} /> Comenzar
          </button>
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

      <Cuestionario
        preguntas={prueba.preguntas}
        respuestas={avance.respuestas}
        responder={responder}
        alEnviar={enviar}
        aviso={
          error && (
            <p role="alert" className="text-red-400">
              {error}
            </p>
          )
        }
        total={prueba.sobre}
      />
    </main>
  );
}
