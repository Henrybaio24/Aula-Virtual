import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { arrayUnion, doc, onSnapshot, setDoc } from "firebase/firestore";
import { Bell, X } from "lucide-react";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import { intentar, useColeccion } from "../ui/Comunes";
import { irAClase, VistaAviso } from "../clases/Avisos";

export default function CampanaDocente({ irA }) {
  const { usuario } = useAuth();
  const generales = useColeccion("avisos", "nivelId", "todos");
  const delNivel = useColeccion("avisos", "nivelId", usuario.nivelId);
  const clases = useColeccion("clases", "nivelId", usuario.nivelId);
  const [leidas, setLeidas] = useState(null);
  const [panel, setPanel] = useState(false);
  const [abierto, setAbierto] = useState(null);

  useEffect(
    () =>
      onSnapshot(doc(db, "lecturas", usuario.correo), (s) =>
        setLeidas(s.data()?.ids ?? []),
      ),
    [usuario.correo],
  );

  const lista = [
    ...generales,
    ...delNivel.filter((a) => a.autorId !== usuario.correo),
  ]
    .filter((a) => !a.fecha || Date.now() - a.fecha.toDate() < 30 * 86400000)
    .sort(
      (a, b) => (b.fecha?.toMillis?.() ?? 0) - (a.fecha?.toMillis?.() ?? 0),
    );
  const nuevo = (a) => leidas && !leidas.includes(`a-${a.id}`);
  const sinLeer = lista.filter(nuevo).length;

  function abrir(a) {
    setPanel(false);
    if (irAClase(clases, a.claseId, "Avisos", irA)) return;
    // Sin clases abiertas: se muestra aquí mismo
    setAbierto(a);
    intentar(() =>
      setDoc(
        doc(db, "lecturas", usuario.correo),
        { ids: arrayUnion(`a-${a.id}`) },
        { merge: true },
      ),
    );
  }

  return (
    <>
      <button
        onClick={() => setPanel(true)}
        aria-label="Avisos"
        className="relative cursor-pointer"
      >
        <Bell />
        {sinLeer > 0 && (
          <span className="absolute -top-2 -right-2 bg-red-600 text-white text-xs rounded-full px-1.5">
            {sinLeer}
          </span>
        )}
      </button>

      {panel &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-black/60 flex justify-end"
            onClick={() => setPanel(false)}
          >
            <aside
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm h-full bg-[#121212] border-l border-[#C9A86C] flex flex-col"
            >
              <header className="bg-[#0F5A3A] p-4 flex justify-between items-center">
                <h2 className="text-xl font-bold">Avisos</h2>
                <button
                  onClick={() => setPanel(false)}
                  aria-label="Cerrar"
                  className="cursor-pointer"
                >
                  <X />
                </button>
              </header>
              <ul className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
                {lista.length === 0 && (
                  <li className="text-center opacity-70 py-10">
                    No hay avisos
                  </li>
                )}
                {lista.map((a) => (
                  <li key={a.id}>
                    <button
                      onClick={() => abrir(a)}
                      className={`w-full text-left rounded-xl p-3 border cursor-pointer ${nuevo(a) ? "bg-neutral-900 border-[#22C55E]" : "border-neutral-800 opacity-60"}`}
                    >
                      <span className="block font-bold truncate">
                        {a.titulo}
                      </span>
                      <span className="block text-xs opacity-70">
                        {a.claseId ? "De clase" : "General"} · {a.autorNombre}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </aside>
          </div>,
          document.body,
        )}

      {abierto && (
        <VistaAviso aviso={abierto} alCerrar={() => setAbierto(null)} />
      )}
    </>
  );
}
