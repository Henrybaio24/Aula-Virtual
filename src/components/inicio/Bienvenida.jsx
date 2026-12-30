import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { GraduationCap, PartyPopper, Presentation } from "lucide-react";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";

export default function Bienvenida() {
  const { usuario } = useAuth();
  const clave = `bienvenida-${usuario.correo}-${usuario.nivelId}`;
  const aplica =
    ["estudiante", "profesor"].includes(usuario.rol) && usuario.nivelId;
  const [ver, setVer] = useState(() => aplica && !localStorage.getItem(clave));
  const [nivel, setNivel] = useState("");

  useEffect(() => {
    if (!ver) return;
    getDoc(doc(db, "niveles", usuario.nivelId)).then((s) =>
      setNivel(s.data()?.nombre ?? ""),
    );
  }, [ver, usuario.nivelId]);

  if (!ver || !nivel) return null;

  const esProfe = usuario.rol === "profesor";
  const Icono = esProfe ? Presentation : GraduationCap;
  const cerrar = () => {
    localStorage.setItem(clave, "vista");
    setVer(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
    >
      <section className="w-full max-w-md rounded-3xl border border-[#C9A86C] bg-gradient-to-br from-[#0F5A3A] to-[#121212] p-8 text-center text-[#F7E9CC] flex flex-col items-center gap-4 shadow-2xl">
        <span className="size-24 rounded-full bg-[#F7E9CC] text-[#0F5A3A] border-4 border-[#C9A86C] flex items-center justify-center">
          <Icono size={48} />
        </span>
        <h2 className="flex items-center gap-2 text-2xl font-bold">
          <PartyPopper className="text-[#C9A86C]" /> ¡Bienvenido!
        </h2>
        <p className="text-lg font-bold break-words">{usuario.nombre}</p>
        <p>
          {esProfe
            ? "Ya eres parte del equipo docente del nivel"
            : "Has sido matriculado en el nivel"}
        </p>
        <p className="rounded-full bg-[#22C55E] text-[#121212] font-bold px-6 py-2">
          {nivel}
        </p>
        <p className="text-sm opacity-80">
          {esProfe
            ? "Gracias por acompañar a nuestros estudiantes."
            : "Aprende, crea e innova. ¡Te deseamos muchos éxitos!"}
        </p>
        <button
          onClick={cerrar}
          className="rounded-full bg-[#F7E9CC] text-[#121212] font-bold px-8 py-3 cursor-pointer hover:bg-white"
        >
          Comenzar
        </button>
      </section>
    </div>
  );
}