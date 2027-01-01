import { createPortal } from "react-dom";
import { X } from "lucide-react";

export function PanelLateral({
  titulo,
  alCerrar,
  subtitulo,
  accionCabecera,
  children,
}) {
  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-black/60 flex justify-end"
      onClick={alCerrar}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm h-full bg-[#121212] border-l border-[#C9A86C] flex flex-col"
      >
        <header className="bg-[#0F5A3A] p-4 flex justify-between items-center gap-2">
          <div>
            <h2 className="text-xl font-bold">{titulo}</h2>
            {subtitulo && <p className="text-xs opacity-80">{subtitulo}</p>}
          </div>
          <div className="flex items-center gap-3">
            {accionCabecera}
            <button
              onClick={alCerrar}
              aria-label="Cerrar"
              className="cursor-pointer"
            >
              <X />
            </button>
          </div>
        </header>
        {children}
      </aside>
    </div>,
    document.body,
  );
}
