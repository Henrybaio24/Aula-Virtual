import { Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../../config/firebase";
import PantallaCompleta from "../ui/PantallaCompleta";
import { boton, campo, finDe, intentar } from "../ui/Comunes";
import { extras, ResponderExtra } from "./tiposExtra";
import { confirmar as preguntar } from "../ui/Alertas";
import { exito } from "../ui/Alertas";
import Cuestionario from "./Cuestionario";
import { useEscala } from "../notas/escala";

export default function ResolverPrueba({ prueba, resultado, alCerrar }) {
  const clave = `borrador-${resultado.id}`;
  const fin = finDe(prueba, resultado.inicio, resultado.reabiertaHasta);
  const [respuestas, setRespuestas] = useState(() => {
    try {
      return (
        JSON.parse(localStorage.getItem(clave)) ??
        prueba.preguntas.map(() => "")
      );
    } catch {
      return prueba.preguntas.map(() => "");
    }
  });
  const [ahora, setAhora] = useState(Date.now());
  const enviado = useRef(false);
  const [enLinea, setEnLinea] = useState(navigator.onLine);
  const { escala } = useEscala();

  useEffect(() => {
    const revisar = () => setEnLinea(navigator.onLine);
    window.addEventListener("online", revisar);
    window.addEventListener("offline", revisar);
    return () => {
      window.removeEventListener("online", revisar);
      window.removeEventListener("offline", revisar);
    };
  }, []);

  const resta = Math.max(fin - ahora, 0);
  const listas = respuestas.filter(Boolean).length;

  useEffect(() => {
    const reloj = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(reloj);
  }, []);

  useEffect(
    () => localStorage.setItem(clave, JSON.stringify(respuestas)),
    [clave, respuestas],
  );

  function enviar() {
    if (enviado.current || !navigator.onLine) return;
    enviado.current = true;
    intentar(async () => {
      try {
        await updateDoc(doc(db, "resultadosPruebas", resultado.id), {
          respuestas: respuestas.map((r, i) =>
            prueba.preguntas[i].tipo === "numerica" && r !== ""
              ? String(Number(r))
              : r,
          ),
          estado: "pendiente_revision",
        });
exito("Enviado correctamente");
      } catch (error) {
        enviado.current = false; // permite volver a intentar
        throw error;
      }
      localStorage.removeItem(clave);
      alCerrar();
    });
  }

  useEffect(() => {
    if (resta === 0) enviar();
  }, [resta, enLinea]);

  async function confirmar() {
    const faltan = prueba.preguntas.length - listas;
    if (
      (await preguntar(
        faltan
          ? `Te faltan ${faltan} preguntas. ¿Enviar de todos modos?`
          : "¿Enviar la prueba?",
      ))
    )
      enviar();
  }

  const responder = (i, valor) => {
    if (resta > 0)
      setRespuestas(respuestas.map((r, j) => (j === i ? valor : r)));
  };
  const reloj = `${Math.floor(resta / 60000)}:${String(Math.floor(resta / 1000) % 60).padStart(2, "0")}`;

  return (
    <PantallaCompleta
      volver="Salir (el tiempo sigue corriendo)"
      alVolver={alCerrar}
    >
      <header className="sticky top-0 bg-[#0F5A3A] rounded-2xl p-4 flex justify-between items-center gap-3">
        <div>
          <h2 className="font-bold text-xl">{prueba.titulo}</h2>
          <p className="text-sm">
            {listas} de {prueba.preguntas.length} respondidas
          </p>
        </div>
        <p
          className={`text-3xl font-bold ${resta < 60000 ? "text-red-400" : ""}`}
        >
          {reloj}
        </p>
      </header>

      <Cuestionario
        preguntas={prueba.preguntas}
        respuestas={respuestas}
        responder={responder}
        alEnviar={enviar}
        bloqueado={!enLinea}
        aviso={
          !enLinea && (
            <p className="rounded-xl bg-red-600 text-white p-3 text-center">
              Sin conexión. Tus respuestas están guardadas. No cierres ni
              recargues la página.
            </p>
          )
        }
        total={escala}
      />
    </PantallaCompleta>
  );
}
