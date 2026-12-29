import { Search, X } from "lucide-react";

export default function Buscador({ valor, alCambiar, texto = "Buscar..." }) {
  return (
    <div className="flex items-center gap-2 w-full max-w-sm px-4 py-2 rounded-full bg-neutral-900 border border-neutral-700 focus-within:border-[#00B8FF] focus-within:ring-2 focus-within:ring-[#00B8FF]/30">
      <Search size={18} className="shrink-0 text-[#C9A86C]" />
      <input
        value={valor}
        onChange={(e) => alCambiar(e.target.value)}
        placeholder={texto}
        aria-label={texto}
        className="flex-1 min-w-0 bg-transparent outline-none"
      />
      {valor && (
        <button
          type="button"
          onClick={() => alCambiar("")}
          aria-label="Limpiar"
          className="cursor-pointer"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
