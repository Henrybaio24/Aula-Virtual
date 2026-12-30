import { estilos } from "../ui/Boton";
import { Plus, X, Trash2, Shuffle, User, Users } from "lucide-react";
import { useState } from "react";
import { boton } from "../ui/Comunes";

export default function EditorGrupos({ estudiantes, grupos, onChange }) {
  const [marcados, setMarcados] = useState([]);
  const [tamano, setTamano] = useState(2);

  const nombre = (correo) =>
    estudiantes.find((e) => e.correo === correo)?.nombre;
  const conGrupo = grupos.flatMap((g) => g.miembros);
  const sinGrupo = estudiantes.filter((e) => !conGrupo.includes(e.correo));
  const elegidos = marcados.filter((c) => sinGrupo.some((e) => e.correo === c));
  const nuevo = (miembros) => ({ id: crypto.randomUUID(), miembros });

  // Guarda los cambios y descarta los grupos que quedaron vacíos
  function actualizar(lista) {
    onChange(lista.filter((g) => g.miembros.length));
    setMarcados([]);
  }

  const marcar = (correo) =>
    setMarcados(
      marcados.includes(correo)
        ? marcados.filter((c) => c !== correo)
        : [...marcados, correo],
    );

  const agregar = (id) =>
    actualizar(
      grupos.map((g) =>
        g.id === id ? { ...g, miembros: [...g.miembros, ...elegidos] } : g,
      ),
    );

  const quitar = (id, correo) =>
    actualizar(
      grupos.map((g) =>
        g.id === id
          ? { ...g, miembros: g.miembros.filter((c) => c !== correo) }
          : g,
      ),
    );

  function alAzar() {
    const mezcla = sinGrupo
      .map((e) => e.correo)
      .sort(() => Math.random() - 0.5);
    const cuantos = Math.max(
      1,
      Math.floor(mezcla.length / Math.max(2, tamano)),
    );
    const nuevos = Array.from({ length: cuantos }, () => []);
    mezcla.forEach((correo, i) => nuevos[i % cuantos].push(correo));
    actualizar([...grupos, ...nuevos.map(nuevo)]);
  }

  return (
    <div className="grid gap-4 md:grid-cols-[280px_1fr] items-start">
      <section className="border border-[#C9A86C] rounded-2xl p-4 flex flex-col gap-3">
        <h3 className="font-bold">Sin grupo ({sinGrupo.length})</h3>
        <ul className="max-h-72 overflow-y-auto flex flex-col gap-1">
          {sinGrupo.map((e) => (
            <li key={e.correo}>
              <label className="flex items-center gap-2 p-2 rounded hover:bg-white/10 cursor-pointer">
                <input
                  type="checkbox"
                  checked={elegidos.includes(e.correo)}
                  onChange={() => marcar(e.correo)}
                />
                {e.nombre}
              </label>
            </li>
          ))}
        </ul>

        {elegidos.length > 0 && (
          <>
            <button
              type="button"
              className={boton}
              onClick={() => actualizar([...grupos, nuevo(elegidos)])}
            >
              <Users size={16} />
              Crear grupo ({elegidos.length})
            </button>
            <button
              type="button"
              className={estilos({ color: "azul", tamano: "chico" })}
              onClick={() =>
                actualizar([...grupos, ...elegidos.map((c) => nuevo([c]))])
              }
            >
              <User size={14} />
              Que trabaje solo
            </button>
          </>
        )}

        {sinGrupo.length > 1 && (
          <div className="flex items-center gap-2 text-sm border-t border-white/10 pt-3">
            Al azar, de
            <input
              type="number"
              min="2"
              value={tamano}
              onChange={(e) => setTamano(Number(e.target.value))}
              className="bg-neutral-800 p-1 rounded w-14"
            />
            <button
              type="button"
              className={estilos({ color: "verde", tamano: "chico" })}
              onClick={alAzar}
            >
              <Shuffle size={14} />
              Armar
            </button>
          </div>
        )}
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {grupos.length === 0 && (
          <p className="opacity-70">Todavía no hay grupos.</p>
        )}
        {grupos.map((g, i) => (
          <article
            key={g.id}
            className="border border-neutral-700 rounded-2xl p-4 flex flex-col gap-2"
          >
            <div className="flex justify-between">
              <h4 className="font-bold text-[#22C55E]">
                {g.miembros.length === 1 ? "Trabaja solo" : `Grupo ${i + 1}`}
              </h4>
              <button
                type="button"
                className={estilos({ color: "rojo", tamano: "chico" })}
                onClick={() => actualizar(grupos.filter((x) => x.id !== g.id))}
              >
                <Trash2 size={14} />
                Deshacer
              </button>
            </div>
            {g.miembros.filter(nombre).map((c) => (
              <p key={c} className="flex justify-between gap-2 text-sm">
                {nombre(c)}
                <button
                  type="button"
                  aria-label={`Quitar a ${nombre(c)}`}
                  className="cursor-pointer"
                  onClick={() => quitar(g.id, c)}
                >
                  <X size={14} />
                  
                </button>
              </p>
            ))}
            {elegidos.length > 0 && (
              <button
                type="button"
                className={estilos({ color: "azul", tamano: "chico" })}
                onClick={() => agregar(g.id)}
              >
                <Plus size={14} />
                Agregar los marcados
              </button>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
