import { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../../config/firebase";
import { AuthContext, useAuth } from "../../contexts/AuthContext";
import Inicio from "../inicio/Inicio";
import Clases from "../clases/Clases";
import Estudiantes from "../usuarios/Estudiantes";
import Entregas from "../tareas/Entregas";
import Calificaciones from "../notas/Calificaciones";

export default function VerNivel() {
  const sesion = useAuth();
  const [niveles, setNiveles] = useState([]);
  const [nivelId, setNivelId] = useState("");
  const [pestana, setPestana] = useState("Inicio");

  useEffect(
    () =>
      onSnapshot(collection(db, "niveles"), (s) =>
        setNiveles(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
      ),
    [],
  );

  const vistas = {
    Inicio: <Inicio irA={setPestana} />,
    Clases: <Clases />,
    Estudiantes: <Estudiantes />,
    Entregas: <Entregas />,
    Notas: <Calificaciones />,
  };

  // Dentro de este bloque, las pantallas creen que eres docente del nivel elegido
  const comoDocente = {
    ...sesion,
    usuario: { ...sesion.usuario, rol: "profesor", nivelId },
  };

  return (
    <div className="w-full max-w-none! px-4 flex flex-col items-center gap-4">
      <select
        value={nivelId}
        onChange={(e) => setNivelId(e.target.value)}
        className="bg-neutral-800 p-2 rounded w-full max-w-sm"
      >
        <option value="">Elige un nivel</option>
        {niveles.map((n) => (
          <option key={n.id} value={n.id}>
            {n.nombre}
          </option>
        ))}
      </select>

      {nivelId && (
        <AuthContext.Provider value={comoDocente} key={nivelId}>
          <div className="flex flex-wrap justify-center gap-2">
            {[
              ...Object.keys(vistas),
              ...(vistas[pestana] ? [] : ["Inicio"]),
            ].map((n) => (
              <button
                key={n}
                onClick={() => setPestana(n)}
                className={`px-4 py-2 rounded-full cursor-pointer ${pestana === n ? "bg-[#22C55E] text-[#121212]" : "border border-[#C9A86C]"}`}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="w-full flex flex-col items-center">
            {vistas[pestana] ?? vistas.Inicio}
          </div>
        </AuthContext.Provider>
      )}
    </div>
  );
}
