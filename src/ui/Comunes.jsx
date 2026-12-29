import { createContext, useContext, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../../config/firebase";
import Buscador from "./Buscador";

import Accion from "./Accion";
import { aviso } from "./Alertas";

export const RanuraContext = createContext(undefined);

export const campo = "bg-neutral-800 p-2 rounded w-full";
export const boton =
  "bg-[#0F5A3A] px-5 py-2.5 rounded-full font-semibold cursor-pointer transition hover:bg-[#22C55E] hover:text-[#121212]";
export const enlace = "text-[#00B8FF] underline cursor-pointer";

export const datosDe = (e) => Object.fromEntries(new FormData(e.target));
export const fechaLocal = (f) =>
  new Date(f.getTime() - f.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);

// Una prueba termina cuando se acaban los minutos o llega la hora de cierre
export const finDe = (prueba, inicio) =>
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

// Buscador, botón de crear y rejilla de tarjetas.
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
      + {nuevo}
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
      {visibles.length === 0 && (
        <p className="opacity-70 text-center py-6">No hay nada para mostrar</p>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 max-h-[60vh] overflow-y-auto">
        {visibles.map(children)}
      </div>
    </div>
  );
}

export function Tarjeta({ imagen, titulo, texto, pie, alAbrir, children }) {
  return (
    <article className="border border-[#C9A86C] rounded-xl p-4 flex flex-col gap-2">
      {imagen}
      <h3 className="font-bold line-clamp-2">{titulo}</h3>
      {texto && <p className="text-sm line-clamp-3">{texto}</p>}
      {pie && <p className="text-xs opacity-70">{pie}</p>}
      <div className="mt-auto flex flex-wrap gap-4 text-sm">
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
      <button className={boton}>Guardar</button>
      {alEliminar && (
        <Accion tipo="eliminar" onClick={alEliminar}>
          Eliminar
        </Accion>
      )}
    </div>
  );
}
