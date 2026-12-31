import { estilos } from "../ui/Boton";
import { Play, Eye, Trash2, Pencil, BarChart3 } from "lucide-react";
import { useEffect, useState } from "react";
import { deleteDoc, doc, setDoc } from "firebase/firestore";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import CrearPrueba from "./CrearPrueba";
import PantallaCompleta from "../ui/PantallaCompleta";
import ResolverPrueba from "./ResolverPrueba";
import ResultadosPrueba from "./ResultadosPrueba";
import { RevisionEstudiante } from "./Revision";
import {
  Rejilla,
  Tarjeta,
  boton,
  enlace,
  finDe,
  intentar,
  useColeccion,
} from "../ui/Comunes";

import { useEscala } from "../notas/escala";
import { aviso } from "../ui/Alertas";
import { confirmar as preguntar } from "../ui/Alertas";
import { exito } from "../ui/Alertas";

export default function Pruebas({
  claseId,
  soloVista,
  alSalir,
  textoVolver = "Volver al inicio",
}) {
  const { usuario } = useAuth();
  const { escala, convertir } = useEscala();
  const esProfe = usuario.rol === "profesor";
  const pruebas = useColeccion("pruebas", "nivelId", usuario.nivelId);
  const resultados = useColeccion(
    "resultadosPruebas",
    esProfe ? "nivelId" : "estudianteId",
    esProfe ? usuario.nivelId : usuario.correo,
  );
  const [vista, setVista] = useState(soloVista ?? null); // { modo, id, resultado }
  const volver = alSalir ? textoVolver : "Volver a las pruebas";
  const cerrar = () => (alSalir ? alSalir() : setVista(null));
  const [, setReloj] = useState(0);
  // Refresca la pantalla para que la prueba se abra y se cierre a su hora
  useEffect(() => {
    const reloj = setInterval(() => setReloj((n) => n + 1), 5000);
    return () => clearInterval(reloj);
  }, []);
  const horario = (p) =>
    p.abre && p.cierra
      ? `Abre: ${p.abre.toDate().toLocaleString()} · Cierra: ${p.cierra.toDate().toLocaleString()}`
      : "Sin horario";
  const prueba = pruebas.find((p) => p.id === vista?.id);
  const dePrueba = (p) => resultados.filter((r) => r.pruebaId === p.id);

  function estado(p) {
    const mio = dePrueba(p)[0];
    if (mio?.estado === "calificado")
      return `Tu nota: ${convertir(mio.nota)}/${escala}`;
    if (mio?.estado === "pendiente_revision")
      return "Enviada, esperando calificación";
    if (!mio && p.abre && p.abre.toDate() > new Date()) return "Aún no abre";
    if (!mio)
      return p.cierra && p.cierra.toDate() < new Date()
        ? "Cerrada"
        : "Disponible";
    return Date.now() > finDe(p, mio.inicio, mio.reabiertaHasta)
      ? "Tiempo agotado"
      : "En curso";
  }

  function comenzar() {
    let r = dePrueba(prueba)[0];
    intentar(async () => {
      if (!r) {
        r = {
          id: `${prueba.id}_${usuario.correo}`,
          pruebaId: prueba.id,
          nivelId: usuario.nivelId,
          estudianteId: usuario.correo,
          nombreEstudiante: usuario.nombre,
          inicio: Date.now(),
          estado: "en_curso",
        };
        await setDoc(doc(db, "resultadosPruebas", r.id), r);
      }
      setVista({ modo: "resolver", id: prueba.id, resultado: r });
    });
  }

  async function eliminar(p) {
    if (dePrueba(p).length > 0)
      return aviso(
        "No se puede eliminar: esta prueba ya tiene resultados registrados",
      );
    if (!(await preguntar(`¿Eliminar "${p.titulo}"?`, { peligro: true })))
      return;
    intentar(async () => {
      await deleteDoc(doc(db, "pruebas", p.id, "privado", "clave"));
      await deleteDoc(doc(db, "pruebas", p.id));
      exito("Eliminado correctamente");
    });
  }
  return (
    <div className="w-full">
      {!soloVista && (
        <Rejilla
          items={pruebas.filter((p) => p.claseId === claseId)}
          nuevo={esProfe && "Crear prueba"}
          alCrear={() => setVista({ modo: "crear" })}
        >
          {(p) => (
            <Tarjeta
              key={p.id}
              titulo={p.titulo}
              pie={`${p.preguntas.length} preguntas · ${p.minutos} minutos · ${horario(p)}`}
            >
              {esProfe ? (
                <>
                  <button
                    onClick={() => setVista({ modo: "resultados", id: p.id })}
                    className={estilos({ color: "verde", tamano: "chico" })}
                  >
                    <BarChart3 size={14} />
                    Resultados ({dePrueba(p).length})
                    {dePrueba(p).some(
                      (r) => r.estado === "pendiente_revision",
                    ) &&
                      ` · ${dePrueba(p).filter((r) => r.estado === "pendiente_revision").length} por revisar`}
                  </button>
                  {dePrueba(p).length === 0 && (
                    <button
                      onClick={() => setVista({ modo: "editar", id: p.id })}
                      className={estilos({ color: "caqui", tamano: "chico" })}
                    >
                      <Pencil size={14} />
                      Editar
                    </button>
                  )}
                  <button
                    onClick={() => eliminar(p)}
                    className={estilos({ color: "rojo", tamano: "chico" })}
                  >
                    <Trash2 size={14} />
                    Eliminar
                  </button>
                </>
              ) : (
                <>
                  <span className="w-full text-[#22C55E]">{estado(p)}</span>
                  {dePrueba(p)[0]?.estado === "calificado" && (
                    <button
                      onClick={() => setVista({ modo: "revision", id: p.id })}
                      className={boton}
                    >
                      <Eye size={16} />
                      Revisar mis respuestas
                    </button>
                  )}
                  {["Disponible", "En curso", "Aún no abre"].includes(
                    estado(p),
                  ) && (
                    <button
                      onClick={() => setVista({ modo: "inicio", id: p.id })}
                      className={boton}
                    >
                      <Eye size={16} />
                      Ver prueba
                    </button>
                  )}
                </>
              )}
            </Tarjeta>
          )}
        </Rejilla>
      )}

      {vista?.modo === "crear" && (
        <CrearPrueba claseId={claseId} alCerrar={cerrar} />
      )}
      {vista?.modo === "editar" && prueba && (
        <CrearPrueba prueba={prueba} alCerrar={cerrar} />
      )}
      {vista?.modo === "resultados" && prueba && (
        <ResultadosPrueba
          prueba={prueba}
          resultados={dePrueba(prueba)}
          volver={volver}
          alCerrar={cerrar}
        />
      )}
      {vista?.modo === "resolver" && prueba && (
        <ResolverPrueba
          prueba={prueba}
          resultado={vista.resultado}
          alCerrar={cerrar}
        />
      )}

      {vista?.modo === "revision" && prueba && dePrueba(prueba)[0] && (
        <RevisionEstudiante
          prueba={prueba}
          resultado={dePrueba(prueba)[0]}
          volver={volver}
          alVolver={cerrar}
        />
      )}

      {vista?.modo === "inicio" && prueba && (
        <PantallaCompleta volver={volver} alVolver={cerrar}>
          <section className="rounded-2xl p-8 text-center bg-gradient-to-br from-[#0F5A3A] to-neutral-900 border border-[#C9A86C] flex flex-col gap-4 items-center">
            <h2 className="text-3xl font-bold">{prueba.titulo}</h2>
            <p>
              {prueba.preguntas.length} preguntas · {prueba.minutos} minutos
            </p>
            <p className="font-bold">{horario(prueba)}</p>
            <p className="max-w-md">
              Tienes un solo intento. Al comenzar, el reloj no se detiene, y
              cuando llegue a cero la prueba se envía sola.
            </p>
            {["Disponible", "En curso"].includes(estado(prueba)) ? (
              <button
                onClick={comenzar}
                className={estilos({ tamano: "grande" })}
              >
                <Play size={16} />
                {dePrueba(prueba)[0] ? "Continuar" : "Comenzar ahora"}
              </button>
            ) : (
              <p className="text-lg font-bold">{estado(prueba)}</p>
            )}
          </section>
        </PantallaCompleta>
      )}
    </div>
  );
}
