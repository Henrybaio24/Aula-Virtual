import { doc, writeBatch } from "firebase/firestore";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import { User, Users } from "lucide-react";

const miGrupo = (tarea, correo) =>
  tarea.grupos?.find((g) => g.miembros.includes(correo));

// Guarda el mismo enlace para cada integrante del grupo
export function entregarTarea(tarea, usuario, enlace) {
  const grupo = miGrupo(tarea, usuario.correo);
  const miembros = grupo?.miembros ?? [usuario.correo];
  const lote = writeBatch(db);

  miembros.forEach((correo, i) =>
    lote.set(doc(db, "entregasTareas", `${tarea.id}_${correo}`), {
      tareaId: tarea.id,
      nivelId: usuario.nivelId,
      estudianteId: correo,
      nombreEstudiante: grupo?.nombres[i] ?? usuario.nombre,
      entregadoPor: usuario.nombre,
      enlace,
      fechaEntrega: new Date(),
      calificado: false,
    }),
  );

  return lote.commit();
}

export function quitarEntrega(tarea, usuario) {
  const miembros = miGrupo(tarea, usuario.correo)?.miembros ?? [usuario.correo];
  const lote = writeBatch(db);
  miembros.forEach((correo) =>
    lote.delete(doc(db, "entregasTareas", `${tarea.id}_${correo}`)),
  );
  return lote.commit();
}

export function Companeros({ tarea }) {
  const { usuario } = useAuth();
  const grupo = miGrupo(tarea, usuario.correo);
  if (!grupo) return null;

  return (
    <div className="rounded-xl bg-[#121212] p-3 text-sm">
      <p className="font-bold text-[#22C55E]">
        {grupo.miembros.length > 1 ? "Tu grupo" : "Trabajas solo"}
      </p>
      {grupo.nombres.map((n, i) => (
        <p key={grupo.miembros[i]}>{n}</p>
      ))}
      {grupo.miembros.length > 1 && (
        <p className="opacity-70 mt-1">Entrega uno solo por todos.</p>
      )}
    </div>
  );
}

export function Modalidad({ tarea }) {
  const grupal = tarea.modalidad === "grupal";
  const Icono = grupal ? Users : User;

  return (
    <span
      className={`inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-xs font-bold ${grupal ? "bg-[#00B8FF] text-[#121212]" : "bg-neutral-700 text-[#F7E9CC]"}`}
    >
      <Icono size={14} /> {grupal ? "Grupal" : "Individual"}
    </span>
  );
}
