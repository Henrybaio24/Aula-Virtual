import { estilos } from "../ui/Boton";
import { X, Save } from "lucide-react";
import { useState } from "react";
import ReactQuill from "react-quill-new";
import DOMPurify from "dompurify";
import "react-quill-new/dist/quill.snow.css";
import { aviso } from "../ui/Alertas";
import { campo } from "../ui/Comunes";
import { esquemaSeccion, validarConZod } from "../../utils/validaciones";

// Estilos del editor en modo oscuro (Tailwind)
const estiloEditor = [
  "[&_.ql-toolbar]:border-neutral-600! [&_.ql-container]:border-neutral-600!",
  "[&_.ql-container]:text-base! [&_.ql-editor]:min-h-56!",
  "[&_.ql-blank::before]:text-neutral-400!",
  "[&_.ql-stroke]:stroke-neutral-200! [&_.ql-fill]:fill-neutral-200!",
  "[&_.ql-picker]:text-neutral-200! [&_.ql-picker-options]:bg-neutral-800!",
  "[&_.ql-tooltip]:bg-neutral-800! [&_.ql-tooltip]:text-neutral-200!",
  "[&_.ql-tooltip]:border-neutral-600! [&_.ql-tooltip]:left-2! [&_.ql-tooltip]:z-10!",
  "[&_.ql-tooltip_input]:text-neutral-900!",
].join(" ");

// Estilos del texto ya publicado
const estiloVista = [
  "[&_.ql-editor]:p-0! [&_.ql-editor]:h-auto! [&_.ql-editor]:overflow-visible!",
  "[&_.ql-editor]:text-base! [&_.ql-editor]:wrap-anywhere! [&_a]:text-[#00B8FF]!",
].join(" ");

const barra = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    [{ size: ["small", false, "large", "huge"] }],
    ["bold", "italic", "underline", "strike"],
    [{ color: [] }, { background: [] }],
    [{ list: "ordered" }, { list: "bullet" }],
    [{ align: [] }],
    ["link", "clean"],
  ],
};

// Las secciones antiguas son texto simple: se convierten a párrafos
function aHtml(bloque) {
  if (!bloque.texto) return "";
  if (bloque.formato === "html") return bloque.texto;
  return bloque.texto
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .split("\n")
    .map((linea) => `<p>${linea || "<br>"}</p>`)
    .join("");
}

// Muestra el texto con su formato, limpiando código peligroso
export function Contenido({ bloque }) {
  return (
    <div className={`ql-snow ${estiloVista}`}>
      <div
        className="ql-editor"
        dangerouslySetInnerHTML={{
          __html: DOMPurify.sanitize(aHtml(bloque), { ADD_ATTR: ["target"] }),
        }}
      />
    </div>
  );
}

export function FormularioSeccion({ bloque = {}, alGuardar, alCancelar }) {
  const [titulo, setTitulo] = useState(bloque.titulo ?? "");
  const [texto, setTexto] = useState(() => aHtml(bloque));
  const [enlace, setEnlace] = useState(bloque.enlace ?? "");

  function enviar(e) {
    e.preventDefault();
    const res = validarConZod(esquemaSeccion, { titulo, texto, enlace });
    if (!res.ok) return aviso(res.error);

    alGuardar({ ...res.datos, formato: "html" });
  }

  return (
    <form
      onSubmit={enviar}
      noValidate
      className="flex flex-col gap-2 border border-[#00B8FF] rounded-xl p-4"
    >
      <input
        value={titulo}
        onChange={(e) => setTitulo(e.target.value)}
        placeholder="Título (ej: Mi presentación)"
        className={campo}
      />
      <div className={estiloEditor}>
        <ReactQuill
          theme="snow"
          value={texto}
          onChange={setTexto}
          modules={barra}
          placeholder="Escribe aquí..."
        />
      </div>
      <input
        value={enlace}
        onChange={(e) => setEnlace(e.target.value)}
        type="url"
        placeholder="Enlace opcional (video, documento...)"
        className={campo}
      />
      <div className="flex gap-4">
        <button className={estilos()}>
          <Save size={16} />
          Guardar
        </button>
        <button
          type="button"
          onClick={alCancelar}
          className={estilos({ color: "caqui", tamano: "chico" })}
        >
          <X size={14} />
          Cancelar
        </button>
      </div>
    </form>
  );
}
