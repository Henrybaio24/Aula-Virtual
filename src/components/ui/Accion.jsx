import {
  BarChart3,
  CheckSquare,
  ExternalLink,
  Eye,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Trash2,
} from "lucide-react";

const azul =
  "border-[#00B8FF]/50 text-[#00B8FF] hover:bg-[#00B8FF] hover:text-[#121212]";
const verde =
  "border-[#22C55E]/50 text-[#22C55E] hover:bg-[#22C55E] hover:text-[#121212]";
const caqui =
  "border-[#C9A86C]/50 text-[#C9A86C] hover:bg-[#C9A86C] hover:text-[#121212]";
const rojo = "border-red-500/50 text-red-400 hover:bg-red-600 hover:text-white";

const tipos = {
  ver: [Eye, azul],
  abrir: [ExternalLink, azul],
  editar: [Pencil, caqui],
  eliminar: [Trash2, rojo],
  calificar: [CheckSquare, verde],
  resultados: [BarChart3, verde],
  estado: [Power, caqui],
  reintento: [RotateCcw, caqui],
  agregar: [Plus, azul],
};

// Botón pequeño con ícono. Con href se comporta como enlace
export default function Accion({
  tipo,
  href,
  onClick,
  className = "",
  children,
}) {
  const [Icono, color] = tipos[tipo];
  const clases = `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold cursor-pointer transition ${color} ${className}`;
  const contenido = (
    <>
      <Icono size={14} /> {children}
    </>
  );

  return href ? (
    <a href={href} target="_blank" rel="noreferrer" className={clases}>
      {contenido}
    </a>
  ) : (
    <button type="button" onClick={onClick} className={clases}>
      {contenido}
    </button>
  );
}
