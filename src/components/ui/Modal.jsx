import { useEffect } from "react";
import { X } from "lucide-react";

export default function Modal({
  titulo,
  alCerrar,
  children,
  ancho = "max-w-md",
}) {
  useEffect(() => {
    const tecla = (e) => e.key === "Escape" && alCerrar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [alCerrar]);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className={`w-full ${ancho} max-h-[90vh] overflow-y-auto bg-[#121212] border border-[#C9A86C] rounded-2xl p-5 flex flex-col gap-4`}
      >
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold">{titulo}</h2>
          <button
            type="button"
            onClick={alCerrar}
            aria-label="Cerrar"
            className="p-1.5 rounded-lg cursor-pointer text-red-400 bg-red-500/15 hover:bg-red-600 hover:text-white transition"
          >
            <X />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
