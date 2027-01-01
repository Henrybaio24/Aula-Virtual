import { estilos } from "../ui/Boton";
import { RotateCcw, Eye, CheckSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "../../config/firebase";
import PantallaCompleta from "../ui/PantallaCompleta";
import { RevisionProfesor, calcularNota } from "./Revision";
import {
  boton,
  enlace,
  finDe,
  intentar,
  celdaBase as celda,
} from "../ui/Comunes";

import { useEscala } from "../notas/escala";
import { aviso, confirmar as preguntar } from "../ui/Alertas";

export default function ResultadosPrueba({
  prueba,
  resultados,
  volver,
  alCerrar,
}) {
  const { convertir } = useEscala();
  const [clave, setClave] = useState(null);
  const [revisando, setRevisando] = useState(null);
  const tieneEscritas = prueba.preguntas.some((p) =>
    ["texto", "codigo"].includes(p.tipo),
  );

  useEffect(() => {
    intentar(async () =>
      setClave(
        (await getDoc(doc(db, "pruebas", prueba.id, "privado", "clave"))).data()
          .respuestas,
      ),
    );
  }, [prueba.id]);

  const guardarNota = (r, puntos, comentario = r.comentario ?? "") =>
    updateDoc(doc(db, "resultadosPruebas", r.id), {
      puntos,
      comentario,
      nota: calcularNota(prueba.preguntas, puntos),
      estado: "calificado",
    });
  const automaticos = (r) =>
    prueba.preguntas.map((p, i) =>
      r.respuestas[i] === clave[i] ? p.puntos : 0,
    );
  const calificadas = resultados.filter((r) => r.estado === "calificado");

  async function publicarRespuestas() {
    if (
      !(await preguntar(
        "Los estudiantes calificados verán las respuestas correctas. Hazlo cuando ya todos hayan rendido la prueba. ¿Continuar?",
      ))
    )
      return;
    intentar(async () => {
      await Promise.all(
        calificadas.map((r) =>
          updateDoc(doc(db, "resultadosPruebas", r.id), { correctas: clave }),
        ),
      );
      aviso("Respuestas publicadas", "exito");
    });
  }

  const pendientes = resultados.filter(
    (r) => r.estado === "pendiente_revision",
  );
  const estado = (r) =>
    r.estado === "calificado"
      ? "Calificada"
      : r.estado === "pendiente_revision"
        ? "Por calificar"
        : Date.now() > finDe(prueba, r.inicio, r.reabiertaHasta)
          ? "No envió"
          : "Resolviendo";

  if (revisando && clave)
    return (
      <RevisionProfesor
        key={revisando.id}
        prueba={prueba}
        resultado={revisando}
        clave={clave}
        alVolver={() => setRevisando(null)}
        alGuardar={(r, puntos, comentario) =>
          intentar(async () => {
            await guardarNota(r, puntos, comentario);
            setRevisando(null);
          })
        }
      />
    );

  return (
    <PantallaCompleta volver={volver} alVolver={alCerrar}>
      <h2 className="text-2xl font-bold">Resultados: {prueba.titulo}</h2>
      {!tieneEscritas && clave && pendientes.length > 0 && (
        <button
          onClick={() =>
            intentar(() =>
              Promise.all(
                pendientes.map((r) => guardarNota(r, automaticos(r))),
              ),
            )
          }
          className={boton}
        >
          <CheckSquare size={16} />
          Calificar automáticamente ({pendientes.length})
        </button>
      )}
      {clave && calificadas.length > 0 && (
        <button
          onClick={publicarRespuestas}
          className={`${estilos({ color: "azul", tamano: "chico" })} self-start`}
        >
          <Eye size={14} />
          Mostrar respuestas correctas a los estudiantes
        </button>
      )}
      <div className="overflow-auto border border-[#C9A86C] rounded-xl">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#0F5A3A]">
            <tr>
              {["Estudiante", "Estado", "Nota", "Acciones"].map((c) => (
                <th key={c} className="p-2">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {resultados.map((r) => (
              <tr key={r.id}>
                <td className={celda}>{r.nombreEstudiante}</td>
                <td className={celda}>{estado(r)}</td>
                <td className={celda}>{convertir(r.nota)}</td>
                <td className={celda}>
                  {r.respuestas && clave && (
                    <button onClick={() => setRevisando(r)} className={enlace}>
                      <Eye size={14} />
                      Revisar
                    </button>
                  )}
                  {estado(r) === "No envió" && (
                    <button
                      onClick={async () =>
                        (await preguntar(
                          `¿Reabrir para ${r.nombreEstudiante}? Tendrá ${prueba.minutos} minutos desde ahora.`,
                        )) &&
                        intentar(() =>
                          updateDoc(doc(db, "resultadosPruebas", r.id), {
                            reabiertaHasta: Date.now() + prueba.minutos * 60000,
                          }),
                        )
                      }
                      className={enlace}
                    >
                      <RotateCcw size={14} />
                      Reabrir
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {resultados.length === 0 && (
          <p className="p-4">Nadie ha comenzado la prueba todavía.</p>
        )}
      </div>
    </PantallaCompleta>
  );
}
