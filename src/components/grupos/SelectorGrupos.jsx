import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import { campo, useColeccion } from "../ui/Comunes";
import EditorGrupos from "./EditorGrupos";

export default function SelectorGrupos({ tarea, resultado }) {
  const { usuario } = useAuth();
  const usuarios = useColeccion("usuarios", "nivelId", usuario.nivelId);
  const [fijos, setFijos] = useState([]);
  const [propios, setPropios] = useState(tarea?.grupos ?? null);
  const [modo, setModo] = useState(
    tarea?.modalidad === "grupal" ? "propios" : "individual",
  );

  useEffect(
    () =>
      onSnapshot(doc(db, "grupos", usuario.nivelId), (s) =>
        setFijos(s.data()?.grupos ?? []),
      ),
    [usuario.nivelId],
  );

  const estudiantes = usuarios.filter(
    (u) => u.rol === "estudiante" && u.activo,
  );
  const elegidos =
    modo === "individual" ? [] : modo === "fijos" ? fijos : (propios ?? fijos);

  // Se guardan los nombres para que cada estudiante vea a sus compañeros
  const grupos = elegidos
    .map((g) => {
      const miembros = g.miembros.filter((c) =>
        estudiantes.some((e) => e.correo === c),
      );
      return {
        id: g.id,
        miembros,
        nombres: miembros.map(
          (c) => estudiantes.find((e) => e.correo === c).nombre,
        ),
      };
    })
    .filter((g) => g.miembros.length);

  const grupoDe = Object.fromEntries(
    grupos.flatMap((g) => g.miembros.map((c) => [c, g.id])),
  );
  const sinGrupo =
    modo === "individual"
      ? 0
      : estudiantes.filter((e) => !grupoDe[e.correo]).length;

  // Deja los datos listos para que el formulario de la tarea los guarde
  resultado.current = {
    sinGrupo,
    datos: {
      modalidad: modo === "individual" ? "individual" : "grupal",
      grupos,
      grupoDe,
    },
  };

  return (
    <div className="flex flex-col gap-3">
      <select
        value={modo}
        onChange={(e) => setModo(e.target.value)}
        className={campo}
      >
        <option value="individual">Individual</option>
        <option value="fijos">Grupal: con los grupos fijos</option>
        <option value="propios">Grupal: grupos para esta tarea</option>
      </select>

      {sinGrupo > 0 && (
        <p className="text-red-400 text-sm">
          Hay {sinGrupo} estudiantes sin grupo.
        </p>
      )}

      {modo === "fijos" &&
        grupos.map((g, i) => (
          <p key={g.id} className="text-sm">
            Grupo {i + 1}: {g.nombres.join(", ")}
          </p>
        ))}

      {modo === "propios" && (
        <EditorGrupos
          estudiantes={estudiantes}
          grupos={propios ?? fijos}
          onChange={setPropios}
        />
      )}
    </div>
  );
}
