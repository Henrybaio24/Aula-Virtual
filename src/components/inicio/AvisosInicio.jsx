import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { Megaphone } from "lucide-react";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import { fechaLocal, useColeccion } from "../ui/Comunes";

export default function AvisosInicio() {
  const { usuario } = useAuth();
  const [avisos, setAvisos] = useState([]);
  const clases = useColeccion("clases", "nivelId", usuario.nivelId);

  useEffect(
    () =>
      onSnapshot(
        query(
          collection(db, "avisos"),
          where("nivelId", "in", [usuario.nivelId, "todos"]),
        ),
        (s) => setAvisos(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
      ),
    [usuario.nivelId],
  );

  const hoy = fechaLocal(new Date()).slice(0, 10);
  const claseDe = (a) => clases.find((c) => c.id === a.claseId);
  const recientes = avisos
    // El estudiante no ve avisos de clases que todavía no abren
    .filter((a) => usuario.rol !== "estudiante" || !(claseDe(a)?.inicio > hoy))
    .sort((a, b) => (b.fecha?.seconds ?? 0) - (a.fecha?.seconds ?? 0))
    .slice(0, 3);

  if (!recientes.length) return null;

  return (
    <section className="border border-[#00B8FF] rounded-xl p-4 flex flex-col gap-2">
      <h3 className="flex items-center gap-2 font-bold text-[#00B8FF]">
        <Megaphone size={18} /> Avisos recientes
      </h3>
      {recientes.map((a) => (
        <details key={a.id} className="bg-neutral-900 rounded-lg p-3">
          <summary className="cursor-pointer">
            <span className="font-bold break-words">{a.titulo}</span>
            <span className="block text-xs opacity-70">
              {claseDe(a)?.titulo ?? "General"} ·{" "}
              {a.fecha?.toDate().toLocaleDateString("es-EC")}
            </span>
          </summary>
          <p className="mt-2 text-sm whitespace-pre-line break-words">
            {a.contenido}
          </p>
        </details>
      ))}
    </section>
  );
}
