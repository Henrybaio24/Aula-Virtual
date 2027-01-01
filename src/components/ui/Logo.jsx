import { useState } from "react";
import { Code2 } from "lucide-react";

export default function Logo({ grande = false }) {
  const [falta, setFalta] = useState(false);

  return (
    <span
      className={`shrink-0 rounded-full bg-[#F7E9CC] border-[#C9A86C] flex items-center justify-center overflow-hidden ${
        grande
          ? "size-40 border-4 shadow-xl shadow-black/50"
          : "size-11 border-2"
      }`}
    >
      {falta ? (
        <Code2 size={grande ? 64 : 24} className="text-[#0F5A3A]" />
      ) : (
        <img
          src="/logo.jpg"
          alt={grande ? "Logo del Club de Programación" : ""}
          onError={() => setFalta(true)}
          className={`size-full object-contain ${grande ? "p-2" : "p-0.5"}`}
        />
      )}
    </span>
  );
}
