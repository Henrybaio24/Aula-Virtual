import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import Buscador from "../ui/Buscador";
import { celdaBase as celda } from "../ui/Comunes";

export default function Estudiantes() {
  const { usuario } = useAuth();
  const [lista, setLista] = useState([]);
  const [buscar, setBuscar] = useState("");

  useEffect(
    () =>
      onSnapshot(
        query(
          collection(db, "usuarios"),
          where("nivelId", "==", usuario.nivelId),
        ),
        (s) =>
          setLista(
            s.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .filter((u) => u.rol === "estudiante"),
          ),
      ),
    [usuario.nivelId],
  );

  const filas = lista
    .filter((u) =>
      `${u.nombre} ${u.correo} ${u.especialidad ?? ""} ${u.curso ?? ""} ${u.paralelo ?? ""}`
        .toLowerCase()
        .includes(buscar.toLowerCase()),
    )
    .sort((a, b) => a.nombre.localeCompare(b.nombre));

  return (
    <div className="w-full max-w-none! px-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl">Estudiantes inscritos</h2>

        <div className="w-full sm:w-72 sm:ml-auto">
          <Buscador
            valor={buscar}
            alCambiar={setBuscar}
            texto="Buscar estudiante, curso..."
          />
        </div>
      </div>
      <p className="text-sm opacity-70">
        {filas.length} de {lista.length} estudiantes
      </p>
      <div className="overflow-auto max-h-[65vh] border border-[#C9A86C] rounded-xl">
        <table className="w-full text-sm text-left">
          <thead className="sticky top-0 bg-[#0F5A3A]">
            <tr>
              {[
                "#",
                "Nombre",
                "Correo",
                "Especialidad",
                "Curso",
                "Paralelo",
                "Estado",
              ].map((c) => (
                <th key={c} className="p-2">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((u, i) => (
              <tr key={u.id}>
                <td className={celda}>{i + 1}</td>
                <td className={celda}>{u.nombre}</td>
                <td className={celda}>{u.correo}</td>
                <td className={celda}>{u.especialidad ?? "—"}</td>
                <td className={celda}>{u.curso ?? "—"}</td>
                <td className={celda}>{u.paralelo ?? "—"}</td>
                <td className={celda}>{u.activo ? "Activo" : "Inactivo"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
