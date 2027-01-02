import { useEffect, useState } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import { useColeccion } from "../ui/Comunes";
import { aviso } from "../ui/Alertas";
import EditorGrupos from "./EditorGrupos";
import { exito } from "../ui/Alertas";

export default function Grupos() {
  const { usuario } = useAuth();
  const usuarios = useColeccion("usuarios", "nivelId", usuario.nivelId);
  const [grupos, setGrupos] = useState([]);
  const estudiantes = usuarios
    .filter((u) => u.rol === "estudiante" && u.activo)
    .sort((a, b) => a.nombre.localeCompare(b.nombre));

  useEffect(
    () =>
      onSnapshot(doc(db, "grupos", usuario.nivelId), (s) =>
        setGrupos(s.data()?.grupos ?? []),
      ),
    [usuario.nivelId],
  );

  // Se guarda solo con cada cambio
  const guardar = (lista) =>
    setDoc(doc(db, "grupos", usuario.nivelId), { grupos: lista })
      .then(() => exito("Guardado correctamente"))
      .catch((error) => aviso("No se pudo guardar: " + error.message, "error"));

  return (
    <div className="w-full max-w-none! px-4 flex flex-col gap-4">
      <p className="opacity-70">
        Grupos fijos del nivel. Los cambios se guardan solos.
      </p>
      <EditorGrupos
        estudiantes={estudiantes}
        grupos={grupos}
        onChange={guardar}
      />
    </div>
  );
}
