import { useEffect, useState } from "react";
import { doc, setDoc } from "firebase/firestore";
import { CalendarDays, CheckCircle2, Clock, ExternalLink, Pencil, Upload } from "lucide-react";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import { boton, campo, datosDe, enlace, intentar } from "../ui/Comunes";
import BotonVolver from "../ui/BotonVolver";

import { entregarTarea, Companeros, Modalidad } from "../grupos/Grupal";
import { useEscala } from "../notas/escala";
import { exito } from "../ui/Alertas";

export const fecha = (f) => {
  const d = f?.toDate ? f.toDate() : f;
  return d
    ? d.toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "short" })
    : "—";
};

const panel = "border border-[#C9A86C]/60 rounded-2xl p-5 bg-neutral-900";

export default function DetalleTarea({
  tarea,
  entregas,
  alVolver,
  alEditar,
  volver = "Volver a las tareas",
}) {
  const { usuario } = useAuth();
  const { escala, convertir } = useEscala();
  const esProfe = usuario.rol === "profesor";
  const [ahora, setAhora] = useState(Date.now());

  useEffect(() => {
    const reloj = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(reloj);
  }, []);

  const limite = tarea.fechaLimite.toDate().getTime();
  const resta = Math.max(limite - ahora, 0);
  const vencida = resta === 0;
  const mia = esProfe ? null : entregas[0];
  const urgente = resta < 24 * 3600000;

  const tiempo = [
    ["Días", Math.floor(resta / 86400000)],
    ["Horas", Math.floor(resta / 3600000) % 24],
    ["Minutos", Math.floor(resta / 60000) % 60],
    ["Segundos", Math.floor(resta / 1000) % 60],
  ];
  const inicio = tarea.creada?.toDate().getTime();
  const avance = inicio
    ? Math.min(100, Math.max(0, ((ahora - inicio) / (limite - inicio)) * 100))
    : null;

  const estado = mia?.calificado
    ? "Calificada"
    : mia
      ? "Entregada"
      : vencida
        ? "Vencida"
        : "Pendiente";
  const color = {
    Calificada: "bg-[#22C55E] text-[#121212]",
    Entregada: "bg-[#00B8FF] text-[#121212]",
    Vencida: "bg-red-600 text-white",
    Pendiente: "bg-[#C9A86C] text-[#121212]",
  }[estado];

  function entregar(e) {
    e.preventDefault();
    const { url } = datosDe(e);
    if (!url.startsWith("https://"))
      return alert("El enlace debe empezar con https://");
    if (Date.now() >= limite) return alert("La tarea ya venció");
    intentar(() => entregarTarea(tarea, usuario, url).then(() => exito("Tarea entregada correctamente")));
  }

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-[#121212] text-[#F7E9CC]">
      <div className="max-w-5xl mx-auto p-4 flex flex-col gap-4">
        <BotonVolver texto={volver} onClick={alVolver} />

        <header className="rounded-2xl p-6 bg-gradient-to-br from-[#0F5A3A] to-neutral-900 border border-[#C9A86C] flex flex-col gap-3">
          {!esProfe && (
            <span
              className={`self-start px-3 py-1 rounded-full text-sm font-bold ${color}`}
            >
              {estado}
            </span>
          )}
          <Modalidad tarea={tarea} />
          <h2 className="text-3xl font-bold break-words">{tarea.titulo}</h2>
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <span className="flex items-center gap-2">
              <CalendarDays size={16} /> Creada: {fecha(tarea.creada)}
            </span>
            <span className="flex items-center gap-2">
              <Clock size={16} /> Vence: {fecha(tarea.fechaLimite)}
            </span>
          </div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[1fr_320px] items-start">
          <section className={panel}>
            <h3 className="text-xl font-bold text-[#22C55E] mb-3">
              Instrucciones
            </h3>
            <p className="whitespace-pre-line break-words leading-relaxed">
              {tarea.descripcion}
            </p>
          </section>

          <div className="flex flex-col gap-4">
            <section className={`${panel} text-center`}>
              <h3 className="font-bold mb-3">
                {vencida ? "El plazo terminó" : "Tiempo restante"}
              </h3>
              <div className="grid grid-cols-4 gap-2">
                {tiempo.map(([nombre, valor]) => (
                  <div key={nombre} className="bg-[#121212] rounded-lg py-2">
                    <p
                      className={`text-2xl font-bold ${urgente ? "text-red-400" : "text-[#22C55E]"}`}
                    >
                      {valor}
                    </p>
                    <p className="text-[10px] opacity-70">{nombre}</p>
                  </div>
                ))}
              </div>
              {avance !== null && (
                <div className="h-2 rounded-full bg-neutral-700 mt-4 overflow-hidden">
                  <div
                    className={`h-full ${urgente ? "bg-red-500" : "bg-[#22C55E]"}`}
                    style={{ width: `${avance}%` }}
                  />
                </div>
              )}
            </section>

            <section className={`${panel} flex flex-col gap-3`}>
              {esProfe ? (
                <>
                  <h3 className="font-bold">
                    {entregas.filter((x) => x.enlace).length} entregas recibidas
                  </h3>
                  <p className="text-sm opacity-70">
                    Para calificar, entra al menú Entregas.
                  </p>
                  <button
                    onClick={alEditar}
                    className={`${boton} flex items-center justify-center gap-2`}
                  >
                    <Pencil size={16} /> Editar tarea
                  </button>
                </>
              ) : (
                <>
                  <h3 className="font-bold">Tu entrega</h3>
                  <Companeros tarea={tarea} />
                  {mia?.enlace ? (
                    <>
                      <p className="flex items-center gap-2 text-sm">
                        <CheckCircle2 size={18} className="text-[#22C55E]" />{" "}
                        Enviada: {fecha(mia.fechaEntrega)}
                      </p>
                      <a
                        href={mia.enlace}
                        target="_blank"
                        rel="noreferrer"
                        className={`${enlace} flex items-center gap-2`}
                      >
                        <ExternalLink size={16} /> Ver mi entrega
                      </a>
                    </>
                  ) : (
                    <p className="text-sm opacity-70">
                      {vencida
                        ? "No enviaste esta tarea."
                        : "Todavía no has enviado nada."}
                    </p>
                  )}

                  {mia?.calificado && (
                    <div className="bg-[#121212] rounded-xl p-4 text-center">
                      <p className="text-4xl font-bold text-[#22C55E]">
                        {convertir(mia.nota)}
                        <span className="text-lg">/{escala}</span>
                      </p>
                      {mia.comentarioProfesor && (
                        <p className="text-sm mt-2">{mia.comentarioProfesor}</p>
                      )}
                    </div>
                  )}

                  {!vencida && !mia?.calificado && (
                    <form onSubmit={entregar} className="flex flex-col gap-2">
                      <input
                        name="url"
                        type="url"
                        required
                        placeholder="Pega el enlace de Drive o GitHub"
                        className={campo}
                      />
                      <button className={boton}>
                        <Upload size={16} />
                        {mia ? "Reemplazar entrega" : "Entregar tarea"}
                      </button>
                      <p className="text-xs opacity-70">
                        En Drive, comparte el archivo con el correo de tu
                        profesor.
                      </p>
                    </form>
                  )}
                </>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
