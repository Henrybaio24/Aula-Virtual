import { ArrowLeft } from "lucide-react";

export default function BotonVolver({ texto = "Volver", onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group self-start inline-flex items-center gap-3 pl-1.5 pr-5 py-1.5 rounded-full bg-neutral-900 border border-[#C9A86C]/60 text-[#F7E9CC] text-sm font-semibold cursor-pointer transition hover:bg-[#0F5A3A] hover:border-[#22C55E] focus-visible:outline-2 focus-visible:outline-[#00B8FF]"
    >
      <span className="flex items-center justify-center size-8 rounded-full bg-[#0F5A3A] transition group-hover:bg-[#22C55E] group-hover:text-[#121212]">
        <ArrowLeft
          size={18}
          className="transition group-hover:-translate-x-0.5"
        />
      </span>
      {texto}
    </button>
  );
}
