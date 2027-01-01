import { useContext, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { arrayUnion, doc, onSnapshot, setDoc } from "firebase/firestore";
import { ExternalLink, Eye, Pencil, X } from "lucide-react";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import { RanuraContext, boton, fechaLocal, intentar } from "../ui/Comunes";
import { estilos } from "../ui/Boton";
import { formatearFecha } from "../../utils/fechas";

const verFecha = (f) => formatearFecha(f, { dateStyle: "long" });

export function irAClase(clases, claseId, pestana, irA) {
  const hoy = fechaLocal(new Date()).slice(0, 10);
  const abiertas = clases.filter((c) => !(c.inicio > hoy));
  const clase = claseId
    ? abiertas.find((c) => c.id === claseId)
    : abiertas.sort((a, b) =>
        (b.inicio ?? "").localeCompare(a.inicio ?? ""),
      )[0];
  if (!clase) return false;
  sessionStorage.setItem("clase", JSON.stringify(clase));
  sessionStorage.setItem("pestana", pestana);
  window.dispatchEvent(
    new CustomEvent("abrir-clase", { detail: { clase, pestana } }),
  );
  irA("Clases");
  return true;
}

export function VistaAviso({ aviso, alCerrar }) {
  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3"
      onClick={alCerrar}
    >
      <article
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90dvh] flex flex-col overflow-hidden rounded-2xl bg-[#141414] border border-[#C9A86C] text-[#F7E9CC] shadow-2xl"
      >
        <header className="relative bg-gradient-to-br from-[#0F5A3A] to-[#093422] text-center px-6 py-6">
          <button
            onClick={alCerrar}
            aria-label="Cerrar"
            className="absolute top-3 right-3 cursor-pointer"
          >
            <X size={20} />
          </button>
          <span className="mx-auto size-14 rounded-full bg-[#F7E9CC] flex items-center justify-center text-2xl">
            📣
          </span>
          <p className="mt-3 text-xs tracking-[0.3em] text-[#C9A86C]">
            COMUNICADO
          </p>
          <h2 className="mt-1 text-2xl font-bold text-white break-words">
            {aviso.titulo}
          </h2>
        </header>
        <div className="p-6 overflow-y-auto">
          <p className="whitespace-pre-wrap break-words leading-relaxed">
            {aviso.contenido}
          </p>
          {aviso.enlace && (
            <a
              href={aviso.enlace}
              target="_blank"
              rel="noreferrer"
              className={`${estilos()} mt-5 w-fit`}
            >
              <ExternalLink size={16} /> Abrir enlace
            </a>
          )}
          <div className="mt-6 pt-4 border-t border-white/10 text-sm">
            <p className="font-bold">{aviso.autorNombre}</p>
            <p className="text-xs text-[#C9A86C]">
              {verFecha(aviso.fecha)} · Club de Programación
            </p>
          </div>
        </div>
      </article>
    </div>,
    document.body,
  );
}

export default function ListaAvisos({
  lista,
  claseId,
  nuevo,
  alCrear,
  alVer,
  alEditar,
  esMio,
}) {
  const { usuario } = useAuth();
  const ranura = useContext(RanuraContext);
  const [leidas, setLeidas] = useState(null);
  const conLectura = usuario.rol !== "admin";

  useEffect(() => {
    if (!conLectura) return;
    return onSnapshot(doc(db, "lecturas", usuario.correo), (s) =>
      setLeidas(s.data()?.ids ?? []),
    );
  }, [usuario.correo, conLectura]);

  function ver(p) {
    alVer(p);
    if (conLectura)
      intentar(() =>
        setDoc(
          doc(db, "lecturas", usuario.correo),
          { ids: arrayUnion(`a-${p.id}`) },
          { merge: true },
        ),
      );
  }

  const crear = nuevo && (
    <button onClick={alCrear} className={boton}>
      + {nuevo}
    </button>
  );

  const columna = (titulo, avisos) => (
    <section className="flex flex-col gap-2 min-w-0">
      <h3 className="font-bold text-[#C9A86C]">{titulo}</h3>
      {avisos.length === 0 && (
        <p className="opacity-70 text-sm py-4">No hay avisos</p>
      )}
      <div className="flex flex-col gap-2 max-h-[60vh] overflow-y-auto">
        {avisos.map((p) => {
          const nuevoAviso =
            leidas &&
            p.autorId !== usuario.correo &&
            !leidas.includes(`a-${p.id}`);
          return (
            <article
              key={p.id}
              className={`rounded-xl border p-3 flex items-center gap-3 ${nuevoAviso ? "border-[#22C55E] bg-[#0F5A3A]/30" : "border-neutral-700 opacity-70"}`}
            >
              <div className="flex-1 min-w-0">
                <p className="font-bold truncate">
                  {nuevoAviso && (
                    <span className="mr-2 text-[10px] px-1.5 py-0.5 rounded-full bg-[#22C55E] text-[#121212]">
                      NUEVO
                    </span>
                  )}
                  {p.titulo}
                </p>
                <p className="text-sm truncate">{p.contenido}</p>
                <p className="text-xs opacity-70">
                  {p.autorNombre} · {verFecha(p.fecha)}
                </p>
              </div>
              {esMio(p) && (
                <button
                  onClick={() => alEditar(p)}
                  aria-label="Editar"
                  className={estilos({ color: "caqui", tamano: "chico" })}
                >
                  <Pencil size={14} />
                </button>
              )}
              <button
                onClick={() => ver(p)}
                className={estilos({ color: "verde", tamano: "chico" })}
              >
                <Eye size={14} /> Ver
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );

  const generales = lista.filter((p) => p.nivelId === "todos");

  return (
    <div className="w-full px-4 flex flex-col gap-3">
      {ranura === undefined ? (
        <div className="self-end">{crear}</div>
      ) : (
        ranura && crear && createPortal(crear, ranura)
      )}
      {claseId ? (
        <div className="grid gap-4 md:grid-cols-2">
          {columna("📢 Generales", generales)}
          {columna(
            "📘 De esta clase",
            lista.filter((p) => p.claseId === claseId),
          )}
        </div>
      ) : (
        columna("📢 Generales", generales)
      )}
    </div>
  );
}
