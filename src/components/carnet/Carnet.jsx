import { Download } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { toPng } from "html-to-image";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import { boton } from "../ui/Comunes";
import { aviso } from "../ui/Alertas";

const PERIODO = "2026 - 2027"; // cámbialo cada año lectivo

// Código fijo para cada estudiante, calculado a partir de su correo
const codigo = (correo) => {
  const n = [...correo].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return `CP-${String(n % 1000000).padStart(6, "0")}`;
};

function Dato({ titulo, valor, ancho = "" }) {
  return (
    <div className={`min-w-0 ${ancho}`}>
      <p className="text-[9px] uppercase tracking-widest text-[#C9A86C]">
        {titulo}
      </p>
      <p className="text-[12px] font-semibold leading-tight break-words">
        {valor || "—"}
      </p>
    </div>
  );
}

export default function Carnet() {
  const { usuario } = useAuth();
  const [nivel, setNivel] = useState("");
  const tarjeta = useRef(null);

  useEffect(
    () =>
      onSnapshot(doc(db, "niveles", usuario.nivelId), (s) =>
        setNivel(s.data()?.nombre ?? ""),
      ),
    [usuario.nivelId],
  );

  async function descargar() {
    try {
      const imagen = await toPng(tarjeta.current, { pixelRatio: 3 });
      const enlace = document.createElement("a");
      enlace.href = imagen;
      enlace.download = `carnet-${usuario.nombre}.png`;
      enlace.click();
    } catch {
      aviso("No se pudo generar la imagen", "error");
    }
  }

  return (
    <div className="w-full flex flex-col items-center gap-5 px-4">
      <div
        ref={tarjeta}
        className="relative w-[270px] h-[428px] shrink-0 overflow-hidden rounded-2xl bg-[#121212] text-[#F7E9CC] flex flex-col text-center"
      >
        {/* Adornos de fondo */}
        <div className="absolute -right-16 -bottom-12 size-48 rounded-full border-[24px] border-[#0F5A3A]/30" />

        <header className="h-28 shrink-0 bg-gradient-to-b from-[#0F5A3A] to-[#0a3d28] border-b-4 border-[#C9A86C] pt-3">
          <p className="text-[10px]">U.E. Fiscal Benito Juárez</p>
          <p className="text-lg font-bold">Club de Programación</p>
          <p className="text-[10px] text-[#22C55E]">
            Aprender • Crear • Innovar
          </p>
        </header>

        {/* El logo queda montado sobre la cabecera */}
        <img
          src="/logo.jpg"
          alt="Logo"
          className="relative mx-auto -mt-8 size-20 shrink-0 rounded-full bg-[#F7E9CC] border-4 border-[#C9A86C] object-contain p-1"
        />

        <div className="relative flex-1 px-4 pt-2 flex flex-col items-center gap-2">
          <p className="text-lg font-bold leading-tight line-clamp-2">
            {usuario.nombre}
          </p>
          <span className="px-3 py-0.5 rounded-full bg-[#22C55E] text-[#121212] text-[10px] font-bold uppercase tracking-widest">
            Estudiante
          </span>
          <div className="w-full grid grid-cols-2 gap-x-2 gap-y-1.5 mt-1">
            <Dato
              titulo="Curso"
              valor={`${usuario.curso ?? ""} ${usuario.paralelo ? `"${usuario.paralelo}"` : ""}`.trim()}
              ancho="col-span-2"
            />
            <Dato
              titulo="Especialidad"
              valor={usuario.especialidad}
              ancho="col-span-2"
            />
            <Dato titulo="Nivel del club" valor={nivel} />
            <Dato titulo="Periodo" valor={PERIODO} />
          </div>
        </div>

        <footer className="relative py-2 bg-[#C9A86C] text-[#121212] font-bold">
          <p className="text-[10px]">CARNET ESTUDIANTIL</p>
          <p className="text-sm tracking-widest">{codigo(usuario.correo)}</p>
        </footer>
      </div>

      <button onClick={descargar} className={boton}>
        <Download size={16} />
        Descargar carnet
      </button>
    </div>
  );
}
