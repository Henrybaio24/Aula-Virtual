import { Save } from "lucide-react";
import { useState } from "react";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import { aviso } from "../ui/Alertas";
import {
  boton,
  campo,
  fechaLocal,
  intentar,
  useColeccion,
  usePeriodo,
} from "../ui/Comunes";
import { formatearFecha } from "../../utils/fechas";

const estados = {
  P: ["Presente", "bg-[#22C55E] text-[#121212]"],
  A: ["Atraso", "bg-[#C9A86C] text-[#121212]"],
  F: ["Falta", "bg-red-600 text-white"],
  J: ["Justificado", "bg-[#00B8FF] text-[#121212]"],
};

const celda = "p-2 border-b border-neutral-800";

export default function Asistencia() {
  const { usuario } = useAuth();
  const usuarios = useColeccion("usuarios", "nivelId", usuario.nivelId);
  const periodo = usePeriodo();
  const todos = useColeccion("asistencias", "nivelId", usuario.nivelId);
  const dias = todos.filter(
    (d) => !periodo?.inicio || d.fecha >= periodo.inicio,
  );
  const hoy = fechaLocal(new Date()).slice(0, 10);
  const [fecha, setFecha] = useState(hoy);
  const [cambios, setCambios] = useState({}); // marcas sin guardar

  const estudiantes = usuarios
    .filter((u) => u.rol === "estudiante" && u.activo)
    .sort((a, b) => a.nombre.localeCompare(b.nombre));
  const guardado = todos.find((d) => d.fecha === fecha);
  const marca = (correo) =>
    cambios[correo] ?? guardado?.registros[correo] ?? "P";

  // Totales de todos los días guardados
  function resumen(correo) {
    const marcas = dias.map((d) => d.registros[correo]).filter(Boolean);
    const contar = (e) => marcas.filter((m) => m === e).length;
    const porcentaje = marcas.length
      ? `${Math.round(((marcas.length - contar("F")) / marcas.length) * 100)}%`
      : "—";
    return {
      faltas: contar("F"),
      atrasos: contar("A"),
      justificados: contar("J"),
      porcentaje,
    };
  }

  const historial = dias
    .filter((d) => d.fecha.startsWith(fecha.slice(0, 7)))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  const verFecha = (f) => f.split("-").reverse().join("/");

  function guardar() {
    intentar(async () => {
      await setDoc(doc(db, "asistencias", `${usuario.nivelId}_${fecha}`), {
        nivelId: usuario.nivelId,
        fecha,
        registros: {
          ...guardado?.registros,
          ...Object.fromEntries(
            estudiantes.map((u) => [u.correo, marca(u.correo)]),
          ),
        },
        tomadoPor: usuario.nombre,
        actualizado: serverTimestamp(),
      });
      setCambios({});
      aviso("Asistencia guardada", "exito");
    });
  }

  const mes = formatearFecha(`${fecha}T00:00`, {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="w-full max-w-none! px-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl">
          Asistencia <span className="capitalize text-[#22C55E]">{mes}</span>
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs opacity-70">
            P: Presente · A: Atraso · F: Falta · J: Justificado
          </p>
          <input
            type="date"
            value={fecha}
            max={hoy}
            onChange={(e) => {
              if (!e.target.value) return;
              setFecha(e.target.value);
              setCambios({});
            }}
            className={`${campo} w-auto!`}
          />
          <button
            onClick={guardar}
            disabled={!estudiantes.length}
            className={`${boton} disabled:opacity-50`}
          >
            <Save size={16} />
            Guardar asistencia
          </button>
        </div>
      </div>

      <p className="text-sm opacity-70">
        {guardado
          ? `Guardada por ${guardado.tomadoPor}`
          : "Este día todavía no está guardado"}
        {Object.keys(cambios).length > 0 && " · Hay cambios sin guardar"}
      </p>

      <div className="overflow-auto max-h-[65vh] border border-[#C9A86C] rounded-xl">
        <table className="w-full text-sm text-left">
          <thead className="sticky top-0 z-10 bg-[#0F5A3A]">
            <tr>
              <th className="p-2 sticky left-0 bg-[#0F5A3A]">Estudiante</th>
              <th className="p-2">Marcando: {verFecha(fecha)}</th>
              {historial.map((d) => (
                <th key={d.id} className="p-2 whitespace-nowrap">
                  {verFecha(d.fecha).slice(0, 2)}
                </th>
              ))}
              {["Faltas", "Atrasos", "Justif.", "Asistencia"].map((t) => (
                <th key={t} className="p-2">
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {estudiantes.map((u) => {
              const r = resumen(u.correo);
              return (
                <tr key={u.id}>
                  <td
                    className={`${celda} sticky left-0 bg-[#121212] min-w-48`}
                  >
                    {u.nombre}
                    <span className="block text-xs opacity-70">
                      {u.curso} {u.paralelo}
                    </span>
                  </td>
                  <td className={celda}>
                    <div className="flex gap-1">
                      {Object.entries(estados).map(([e, [nombre, color]]) => (
                        <button
                          key={e}
                          onClick={() =>
                            setCambios({ ...cambios, [u.correo]: e })
                          }
                          title={nombre}
                          aria-label={nombre}
                          aria-pressed={marca(u.correo) === e}
                          className={`size-8 shrink-0 rounded-full text-xs font-bold cursor-pointer ${marca(u.correo) === e ? color : "border border-neutral-700"}`}
                        >
                          {e}
                        </button>
                      ))}
                    </div>
                  </td>
                  {historial.map((d) => (
                    <td key={d.id} className={`${celda} text-center font-bold`}>
                      {d.registros[u.correo] ?? "—"}
                    </td>
                  ))}
                  <td className={celda}>{r.faltas}</td>
                  <td className={celda}>{r.atrasos}</td>
                  <td className={celda}>{r.justificados}</td>
                  <td className={celda}>{r.porcentaje}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!estudiantes.length && <p className="p-4">No hay estudiantes.</p>}
      </div>
    </div>
  );
}
