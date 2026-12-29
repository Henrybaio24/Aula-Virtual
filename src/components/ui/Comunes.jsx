import { createContext, useContext, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { collection, onSnapshot, query, where, doc } from "firebase/firestore";
import { db } from "../../config/firebase";
import Buscador from "./Buscador";

import Accion from "./Accion";
import { aviso } from "./Alertas";
import { estilos } from "./Boton";
import { Plus, Save } from "lucide-react";

export const RanuraContext = createContext(undefined);

export const campo =
  "bg-neutral-900 border border-white/10 px-3 py-1.5 rounded-lg w-full text-sm";
export const boton = estilos();
export const enlace = estilos({ color: "azul", tamano: "chico" });

export const datosDe = (e) => Object.fromEntries(new FormData(e.target));
export const fechaLocal = (f) =>
  new Date(f.getTime() - f.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);

// Una prueba termina cuando se acaban los minutos o llega la hora de cierre
export const finDe = (prueba, inicio, reabiertaHasta) =>
  reabiertaHasta ??
  Math.min(
    inicio + prueba.minutos * 60000,
    prueba.cierra?.toDate().getTime() ?? Infinity,
  );

// Ejecuta una operación y avisa si falla
export async function intentar(accion) {
  try {
    await accion();
  } catch (error) {
    aviso("No se pudo completar: " + error.message, "error");
  }
}

export function useColeccion(nombre, filtro, valor) {
  const [lista, setLista] = useState([]);
  useEffect(
    () =>
      onSnapshot(
        query(collection(db, nombre), where(filtro, "==", valor)),
        (s) => setLista(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
      ),
    [nombre, filtro, valor],
  );
  return lista;
}

// Buscador, botón de crear y lista en filas.
// Dentro de una clase no hay buscador y el botón sube a la franja de arriba.
export function Rejilla({ items, nuevo, alCrear, children }) {
  const ranura = useContext(RanuraContext);
  const enClase = ranura !== undefined;
  const [buscar, setBuscar] = useState("");
  const visibles = items.filter((x) =>
    x.titulo.toLowerCase().includes(buscar.toLowerCase()),
  );
  const botonCrear = nuevo && (
    <button onClick={alCrear} className={boton}>
      <Plus size={16} /> {nuevo}
    </button>
  );

  return (
    <div className="w-full flex flex-col gap-3 px-4">
      {enClase ? (
        ranura && botonCrear && createPortal(botonCrear, ranura)
      ) : (
        <div className="flex flex-wrap justify-between items-center gap-3">
          <Buscador valor={buscar} alCambiar={setBuscar} />
          {botonCrear}
        </div>
      )}
      {visibles.length === 0 ? (
        <p className="opacity-70 text-center py-6">No hay nada para mostrar</p>
      ) : (
        <div className="flex flex-col max-h-[60vh] overflow-y-auto border border-[#C9A86C] rounded-xl divide-y divide-white/10">
          {visibles.map(children)}
        </div>
      )}
    </div>
  );
}

export function Tarjeta({ imagen, titulo, texto, pie, alAbrir, children }) {
  return (
    <article className="shrink-0 flex flex-col sm:flex-row sm:items-center gap-4 p-3 transition hover:bg-white/5">
      {imagen && (
        <div className="w-full h-36 sm:w-36 sm:h-20 shrink-0 overflow-hidden rounded-lg bg-neutral-800 *:w-full *:h-full">
          {imagen}
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col gap-1">
        <h3 className="font-bold text-base break-words">{titulo}</h3>
        {texto && (
          <p className="text-sm opacity-70 line-clamp-1 break-words">{texto}</p>
        )}
        {pie && <p className="text-xs text-[#C9A86C]">{pie}</p>}
      </div>

      <div className="flex flex-wrap items-center gap-4 text-sm shrink-0 sm:justify-end">
        {alAbrir && (
          <Accion tipo="ver" onClick={alAbrir}>
            Ver
          </Accion>
        )}
        {children}
      </div>
    </article>
  );
}

export function BotonesForm({ alEliminar }) {
  return (
    <div className="flex justify-between items-center">
      <button className={boton}>
        <Save size={16} /> Guardar
      </button>
      {alEliminar && (
        <Accion tipo="eliminar" onClick={alEliminar}>
          Eliminar
        </Accion>
      )}
    </div>
  );
}

export function usePeriodo() {
  const [periodo, setPeriodo] = useState(null);
  useEffect(
    () =>
      onSnapshot(doc(db, "periodo", "actual"), (s) =>
        setPeriodo(s.data() ?? null),
      ),
    [],
  );
  return periodo;
}