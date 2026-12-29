import { cva } from "class-variance-authority";
import { twMerge } from "tailwind-merge";

// Aquí se cambia el estilo de TODOS los botones
export const estilos = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg font-semibold shadow-sm cursor-pointer transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00B8FF] disabled:opacity-50 disabled:pointer-events-none",
  {
    variants: {
      color: {
        principal: "bg-[#0F5A3A] text-white hover:bg-[#22C55E] hover:text-[#121212]",
        azul: "bg-[#00B8FF]/15 text-[#00B8FF] hover:bg-[#00B8FF] hover:text-[#121212]",
        verde: "bg-[#22C55E]/15 text-[#22C55E] hover:bg-[#22C55E] hover:text-[#121212]",
        caqui: "bg-[#C9A86C]/15 text-[#C9A86C] hover:bg-[#C9A86C] hover:text-[#121212]",
        rojo: "bg-red-500/15 text-red-400 hover:bg-red-600 hover:text-white",
      },
      tamano: {
        chico: "px-3 py-1.5 text-xs",
        normal: "px-4 py-2 text-sm",
        grande: "px-6 py-3 text-base",
      },
    },
    defaultVariants: { color: "principal", tamano: "normal" },
  }
);

export default function Boton({ color, tamano, href, className, type = "button", ...props }) {
  const clases = twMerge(estilos({ color, tamano }), className);

  return href ? (
    <a href={href} target="_blank" rel="noreferrer" className={clases} {...props} />
  ) : (
    <button type={type} className={clases} {...props} />
  );
}