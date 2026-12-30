import { Upload } from "lucide-react";
import { useState } from "react";
import { doc, serverTimestamp, writeBatch } from "firebase/firestore";
import { db } from "../../config/firebase";
import Modal from "../ui/Modal";
import { campo, boton } from "../ui/Comunes";
import { aviso, exito } from "../ui/Alertas";

export default function ImportarEstudiantes({ datos, alCerrar }) {
  const [texto, setTexto] = useState("");
  const [nivelId, setNivelId] = useState("");
  const [guardando, setGuardando] = useState(false);

  // Busca el nombre tal como está creado, sin importar mayúsculas
  const buscar = (lista, valor) =>
    lista.find((x) => x.nombre.toLowerCase() === valor.toLowerCase())?.nombre;

  const vistos = new Set(datos.usuarios.map((u) => u.id));

  // Cada línea es una fila de Excel y cada tabulación separa las columnas
  const filas = texto
    .split("\n")
    .map((linea) => linea.split("\t").map((c) => c.trim()))
    .filter((c) => c.some(Boolean) && c[0].toLowerCase() !== "nombre")
    .map(
      ([
        nombre = "",
        email = "",
        curso = "",
        paralelo = "",
        especialidad = "",
      ]) => {
        const correo = email.toLowerCase();
        let error = "";
        if (!nombre) error = "Falta el nombre";
        else if (!/^[^\s@\/]+@[^\s@\/]+\.[^\s@\/]+$/.test(correo))
          error = "Correo no válido";
        else if (vistos.has(correo)) error = "Correo ya registrado o repetido";
        else if (!buscar(datos.cursos, curso)) error = "El curso no existe";
        else if (!buscar(datos.paralelos, paralelo))
          error = "El paralelo no existe";
        else if (especialidad && !buscar(datos.especialidades, especialidad))
          error = "La especialidad no existe";
        vistos.add(correo);
        return {
          nombre,
          correo,
          error,
          curso: buscar(datos.cursos, curso) ?? curso,
          paralelo: buscar(datos.paralelos, paralelo) ?? paralelo,
          especialidad: buscar(datos.especialidades, especialidad) ?? "",
        };
      },
    );

  const validas = filas.filter((f) => !f.error);

  async function importar() {
    if (!nivelId) return aviso("Elige el nivel");
    setGuardando(true);
    try {
      // Firestore admite hasta 500 escrituras por lote
      for (let i = 0; i < validas.length; i += 400) {
        const lote = writeBatch(db);
        validas.slice(i, i + 400).forEach(({ error, ...estudiante }) =>
          lote.set(doc(db, "usuarios", estudiante.correo), {
            ...estudiante,
            nivelId,
            rol: "estudiante",
            activo: true,
            fechaRegistro: serverTimestamp(),
          }),
        );
        await lote.commit();
      }
      exito(`${validas.length} estudiantes registrados`);
      alCerrar();
    } catch (error) {
      aviso("No se pudo importar: " + error.message, "error");
      setGuardando(false);
    }
  }

  return (
    <Modal titulo="Importar desde Excel" ancho="max-w-3xl" alCerrar={alCerrar}>
      <select
        value={nivelId}
        onChange={(e) => setNivelId(e.target.value)}
        className={campo}
      >
        <option value="">Nivel de estos estudiantes</option>
        {datos.niveles.map((n) => (
          <option key={n.id} value={n.id}>
            {n.nombre}
          </option>
        ))}
      </select>
      <textarea
        rows="6"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        className={campo}
        placeholder="Copia las celdas en Excel y pégalas aquí (Ctrl + V)"
      />

      {filas.length > 0 && (
        <ul className="max-h-48 overflow-y-auto text-sm">
          {filas.map((f, i) => (
            <li key={i} className={f.error ? "text-red-400" : "text-[#22C55E]"}>
              {f.error ? "✗" : "✓"} {f.nombre} · {f.correo}{" "}
              {f.error && `— ${f.error}`}
            </li>
          ))}
        </ul>
      )}

      <button
        onClick={importar}
        disabled={!validas.length || guardando}
        className={`${boton} disabled:opacity-50`}
      >
        <Upload size={16} />
        {guardando ? "Guardando..." : `Registrar ${validas.length} estudiantes`}
      </button>
    </Modal>
  );
}
