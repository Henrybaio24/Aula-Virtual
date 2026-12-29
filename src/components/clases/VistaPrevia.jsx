import { useState } from "react";
import { FileText, Play } from "lucide-react";

// Convierte un enlace de Drive, Documentos de Google o YouTube en uno que se puede incrustar
export function enlacePrevio(url) {
  try {
    const u = new URL(url);
    const id = u.pathname.match(/\/d\/([\w-]+)/)?.[1];
    if (u.hostname === "drive.google.com") {
      const archivo = id ?? u.searchParams.get("id");
      return archivo
        ? `https://drive.google.com/file/d/${archivo}/preview`
        : null;
    }
    if (u.hostname === "docs.google.com") {
      const tipo = u.pathname.split("/")[1];
      return id && ["document", "spreadsheets", "presentation"].includes(tipo)
        ? `https://docs.google.com/${tipo}/d/${id}/preview`
        : null;
    }
    const video =
      u.hostname === "youtu.be"
        ? u.pathname.slice(1)
        : ["youtube.com", "www.youtube.com", "m.youtube.com"].includes(
              u.hostname,
            )
          ? (u.searchParams.get("v") ??
            u.pathname.match(/\/(?:shorts|live|embed)\/([\w-]+)/)?.[1])
          : null;
    return video ? `https://www.youtube.com/embed/${video}` : null;
  } catch {
    return null;
  }
}

// Imagen pequeña del recurso, obtenida a partir del enlace incrustable
function imagenDe(url) {
  const previo = enlacePrevio(url);
  const video = previo?.match(/youtube\.com\/embed\/([\w-]+)/)?.[1];
  if (video)
    return {
      src: `https://img.youtube.com/vi/${video}/hqdefault.jpg`,
      video: true,
    };
  const id = previo?.match(/\/d\/([\w-]+)/)?.[1];
  return {
    src: id ? `https://drive.google.com/thumbnail?id=${id}&sz=w600` : null,
    video: false,
  };
}

export function Miniatura({ url, titulo, alAbrir }) {
  const { src, video } = imagenDe(url);
  const [fallo, setFallo] = useState(null);

  return (
    <button
      type="button"
      onClick={alAbrir}
      aria-label={`Ver ${titulo}`}
      className="relative w-full h-40 rounded-lg overflow-hidden bg-neutral-900 flex items-center justify-center cursor-pointer hover:opacity-80"
    >
      {src && fallo !== src ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          onError={() => setFallo(src)}
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <FileText size={48} className="text-[#C9A86C]" />
      )}
      {video && (
        <span className="absolute rounded-full bg-black/70 text-white p-3">
          <Play size={24} />
        </span>
      )}
    </button>
  );
}

export default function VistaPrevia({ url, titulo }) {
  const previo = enlacePrevio(url);
  if (!previo)
    return (
      <p className="text-sm opacity-70">
        Este enlace no tiene vista previa. Ábrelo en otra pestaña.
      </p>
    );
  return (
    <iframe
      src={previo}
      title={titulo}
      allow="autoplay; fullscreen"
      allowFullScreen
      className="w-full h-[70vh] rounded-xl border border-[#C9A86C] bg-neutral-900"
    />
  );
}
