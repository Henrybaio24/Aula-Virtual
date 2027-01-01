import { estilos } from "../ui/Boton";
import { useEffect, useState } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import {
  BookOpen,
  Plus,
  Trash2,
  ArrowDown,
  ArrowUp,
  Pencil,
  ExternalLink,
} from "lucide-react";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import Agenda from "./Agenda";
import { Contenido, FormularioSeccion } from "./EditorSeccion";
import { aviso } from "../ui/Alertas";

export default function Inicio({ irA }) {
  const { usuario } = useAuth();
  const esProfe = usuario.rol === "profesor";
  const [nivel, setNivel] = useState(null);
  const [bloques, setBloques] = useState([]);
  const [editando, setEditando] = useState(null);

  useEffect(() => {
    const a = onSnapshot(doc(db, "niveles", usuario.nivelId), (s) =>
      setNivel(s.data()),
    );
    const b = onSnapshot(doc(db, "presentaciones", usuario.nivelId), (s) =>
      setBloques(s.data()?.bloques ?? []),
    );
    return () => {
      a();
      b();
    };
  }, [usuario.nivelId]);

  async function guardarLista(lista) {
    try {
      await setDoc(doc(db, "presentaciones", usuario.nivelId), {
        bloques: lista,
      });
      setEditando(null);
    } catch (error) {
      aviso("No se pudo guardar: " + error.message);
    }
  }

  function mover(i, paso) {
    const lista = [...bloques];
    [lista[i], lista[i + paso]] = [lista[i + paso], lista[i]];
    guardarLista(lista);
  }

  const formulario = (b) => (
    <FormularioSeccion
      bloque={b}
      alCancelar={() => setEditando(null)}
      alGuardar={(d) =>
        guardarLista(
          editando === "nuevo"
            ? [...bloques, d]
            : bloques.map((x, i) => (i === editando ? d : x)),
        )
      }
    />
  );

  const accesos = [{ nombre: "Clases", Icono: BookOpen }];

  return (
    <div className="w-full max-w-7xl! px-4 flex flex-col gap-6">
      <section className="rounded-2xl p-8 text-center bg-gradient-to-br from-[#0F5A3A] to-[#121212] border border-[#C9A86C]">
        <p className="text-[#22C55E]">Aprender • Crear • Innovar</p>
        <h2 className="text-3xl font-bold mt-2">¡Hola, {usuario.nombre}!</h2>
        <p className="text-xl mt-1">{`Bienvenido a ${nivel?.nombre ?? ""}`}</p>
        <p className="mt-3 whitespace-pre-line">{nivel?.descripcion}</p>
      </section>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] items-start">
        <div className="flex flex-col gap-6 min-w-0">
          {bloques.length === 0 && !esProfe && (
            <p className="border border-neutral-800 rounded-xl p-5 text-center opacity-70">
              Tu docente todavía no ha publicado información del curso.
            </p>
          )}
          {bloques.map((b, i) =>
            editando === i ? (
              <div key={i}>{formulario(b)}</div>
            ) : (
              <article
                key={i}
                className="border border-[#C9A86C] rounded-xl p-5 flex flex-col gap-2"
              >
                <h3 className="text-xl font-bold text-[#22C55E]">{b.titulo}</h3>
                <Contenido bloque={b} />
                {b.enlace && (
                  <a
                    href={b.enlace}
                    target="_blank"
                    rel="noreferrer"
                    className={estilos({ color: "azul", tamano: "chico" })}
                  >
                    <ExternalLink size={14} />
                    Abrir enlace
                  </a>
                )}
                {esProfe && editando === null && (
                  <div className="flex gap-4 text-sm border-t border-neutral-800 pt-2">
                    <button
                      onClick={() => setEditando(i)}
                      className={estilos({ color: "caqui", tamano: "chico" })}
                    >
                      <Pencil size={14} />
                      Editar
                    </button>
                    {i > 0 && (
                      <button
                        onClick={() => mover(i, -1)}
                        className={estilos({ color: "azul", tamano: "chico" })}
                      >
                        <ArrowUp size={14} />
                        Subir
                      </button>
                    )}
                    {i < bloques.length - 1 && (
                      <button
                        onClick={() => mover(i, 1)}
                        className={estilos({ color: "azul", tamano: "chico" })}
                      >
                        <ArrowDown size={14} />
                        Bajar
                      </button>
                    )}
                    <button
                      onClick={() =>
                        confirm(`¿Eliminar "${b.titulo}"?`) &&
                        guardarLista(bloques.filter((_, j) => j !== i))
                      }
                      className={estilos({ color: "rojo", tamano: "chico" })}
                    >
                      <Trash2 size={14} />
                      Eliminar
                    </button>
                  </div>
                )}
              </article>
            ),
          )}

          {esProfe &&
            (editando === "nuevo"
              ? formulario()
              : editando === null && (
                  <button
                    onClick={() => setEditando("nuevo")}
                    className={`${estilos({ color: "caqui", tamano: "chico" })} p-4`}
                  >
                    <Plus size={16} />
                    Agregar sección
                  </button>
                ))}
        </div>

        <aside className="flex flex-col gap-4 min-w-0 lg:sticky lg:top-0">
          <div className="grid gap-3">
            {accesos.map(({ nombre, Icono }) => (
              <button
                key={nombre}
                onClick={() => {
                  sessionStorage.setItem("clase", "null");
                  window.dispatchEvent(
                    new CustomEvent("abrir-clase", {
                      detail: { clase: null, pestana: "Material" },
                    }),
                  );
                  irA(nombre);
                }}
                className="flex flex-col items-center gap-2 border border-[#C9A86C] rounded-xl p-4 hover:border-[#00B8FF] cursor-pointer"
              >
                <Icono className="text-[#22C55E]" />
                <span className="font-bold">{nombre}</span>
              </button>
            ))}
          </div>
          <Agenda />
        </aside>
      </div>
    </div>
  );
}
