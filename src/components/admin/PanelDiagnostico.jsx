import { estilos } from "../ui/Boton";
import {
  Trash2,
  Eye,
  RefreshCw,
  EyeOff,
  Lock,
  Unlock,
  Pencil,
  Plus,
  Mail,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import CrearPrueba from "../pruebas/CrearPrueba";
import { RevisionProfesor, calcularNota } from "../pruebas/Revision";
import { boton, campo, enlace, intentar } from "../ui/Comunes";
import { confirmar as preguntar } from "../ui/Alertas";
import { exito } from "../ui/Alertas";

const celda = "p-2 border-b border-neutral-800 text-left";

function useTodo(nombre) {
  const [lista, setLista] = useState([]);
  useEffect(
    () =>
      onSnapshot(collection(db, nombre), (s) =>
        setLista(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
      ),
    [nombre],
  );
  return lista;
}

export default function PanelDiagnostico() {
  const { usuario } = useAuth();
  const aspirantes = useTodo("aspirantes");
  const codigos = useTodo("codigos");
  const niveles = useTodo("niveles");
  const [prueba, setPrueba] = useState(undefined);
  const [clave, setClave] = useState(null);
  const [editando, setEditando] = useState(false);
  const [revisando, setRevisando] = useState(null);

  const esAdmin = usuario.rol === "admin";
  const [oculto, setOculto] = useState(false);

  useEffect(
    () =>
      onSnapshot(doc(db, "diagnostico", "config"), (s) =>
        setOculto(s.data()?.oculto ?? false),
      ),
    [],
  );

  // Al ocultarlo también se cierra el enlace
  function ocultar() {
    intentar(async () => {
      const lote = writeBatch(db);
      lote.set(doc(db, "diagnostico", "config"), { oculto: !oculto });
      if (!oculto && prueba)
        lote.update(doc(db, "diagnostico", "actual"), { abierto: false });
      await lote.commit();
    });
  }

  useEffect(
    () =>
      onSnapshot(doc(db, "diagnostico", "actual"), (s) =>
        setPrueba(s.exists() ? { id: s.id, ...s.data() } : null),
      ),
    [],
  );

  useEffect(() => {
    if (editando) return;
    intentar(async () =>
      setClave(
        (
          await getDoc(doc(db, "diagnostico", "actual", "privado", "clave"))
        ).data()?.respuestas ?? null,
      ),
    );
  }, [editando]);

  // Puntos automáticos; las respuestas escritas quedan para el docente
  function puntaje(a) {
    if (!prueba) return "—";
    const total =
      prueba.sobre || prueba.preguntas.reduce((s, p) => s + p.puntos, 0);
    // La nota se guarda sobre 10 y se muestra sobre el total
    const mostrar = (n) => `${Math.round(n * total * 10) / 100}/${total}`;

    if (a.nota !== undefined) return mostrar(a.nota);
    if (!clave) return "—";
    if (prueba.preguntas.some((p) => p.tipo === "texto"))
      return "Por calificar";
    const puntos = prueba.preguntas.map((p, i) =>
      a.respuestas[i] === clave[i] ? p.puntos : 0,
    );
    return mostrar(calcularNota(prueba.preguntas, puntos));
  }

  // Cada asignación crea un código personal nuevo
  function asignar(a, nivelId) {
    intentar(async () => {
      const lote = writeBatch(db);
      if (a.codigo) lote.delete(doc(db, "codigos", a.codigo));
      let codigo = null;
      if (nivelId) {
        codigo = Math.random()
          .toString(36)
          .slice(2, 8)
          .toUpperCase()
          .padEnd(6, "7");
        lote.set(doc(db, "codigos", codigo), {
          nivelId,
          nombre: a.nombre,
          curso: a.curso,
          paralelo: a.paralelo,
        });
      }
      lote.update(doc(db, "aspirantes", a.id), {
        nivelId,
        codigo,
        asignadoPor: usuario.nombre,
      });
      await lote.commit();
      exito("Nivel actualizado");
    });
  }

  // Abre Gmail con el mensaje listo; el docente solo presiona Enviar
  function enlaceCorreo(a) {
    const texto = [
      `Hola ${a.nombre}:`,
      "",
      "Ya puedes ingresar al sistema del Club de Programación.",
      `Tu código personal es: ${a.codigo}`,
      "",
      "Pasos:",
      `1. Entra a ${window.location.origin}`,
      "2. Presiona Iniciar sesión con Google y usa tu correo de Gmail.",
      "3. Escribe tu código y presiona Ingresar.",
      "",
      "El código sirve una sola vez, no lo compartas. Después entrarás solo con Google.",
    ].join("\n");
    return (
      `https://mail.google.com/mail/?authuser=${encodeURIComponent(import.meta.env.VITE_CORREO_CLUB)}&view=cm&fs=1` +
      +`&to=${encodeURIComponent(a.correo ?? "")}` +
      `&su=${encodeURIComponent("Tu código de ingreso al Club de Programación")}` +
      `&body=${encodeURIComponent(texto)}`
    );
  }

  async function eliminar(a) {
    if (
      !(await preguntar(`¿Eliminar el diagnóstico de ${a.nombre}?`, {
        peligro: true,
      }))
    )
      return;
    intentar(async () => {
      const lote = writeBatch(db);
      if (a.codigo) lote.delete(doc(db, "codigos", a.codigo));
      lote.delete(doc(db, "aspirantes", a.id));
      await lote.commit();
      exito("Eliminado correctamente");
    });
  }

  if (prueba === undefined) return <p className="px-4">Cargando...</p>;

  if (editando)
    return (
      <div className="w-full max-w-none!">
        <CrearPrueba
          diagnostico
          prueba={prueba ?? undefined}
          alCerrar={() => setEditando(false)}
        />
      </div>
    );

  if (revisando && clave && prueba)
    return (
      <div className="w-full max-w-none!">
        <RevisionProfesor
          prueba={prueba}
          resultado={{ ...revisando, nombreEstudiante: revisando.nombre }}
          clave={clave}
          alVolver={() => setRevisando(null)}
          alGuardar={(r, puntos, comentario) =>
            intentar(async () => {
              await updateDoc(doc(db, "aspirantes", r.id), {
                puntos,
                comentario,
                nota: calcularNota(prueba.preguntas, puntos),
                calificadoPor: usuario.nombre,
              });
              setRevisando(null);
            })
          }
        />
      </div>
    );

  return (
    <div className="w-full max-w-none! px-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl">
          Diagnóstico ({aspirantes.filter((a) => !a.codigo).length} sin nivel)
        </h2>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() =>
              aspirantes.length
                ? alert("Ya hay respuestas: no se pueden cambiar las preguntas")
                : setEditando(true)
            }
            className={boton}
          >
            {prueba ? <Pencil size={16} /> : <Plus size={16} />}
            {prueba ? "Editar prueba" : "Crear prueba"}
          </button>
          {esAdmin && prueba && !oculto && (
            <button
              onClick={() =>
                intentar(() =>
                  updateDoc(doc(db, "diagnostico", "actual"), {
                    abierto: !prueba.abierto,
                  }),
                )
              }
              className={boton}
            >
              {prueba.abierto ? <Lock size={16} /> : <Unlock size={16} />}
              {prueba.abierto ? "Cerrar diagnóstico" : "Abrir diagnóstico"}
            </button>
          )}
          {esAdmin && (
            <button onClick={ocultar} className={boton}>
              {oculto ? <Eye size={16} /> : <EyeOff size={16} />}
              {oculto ? "Mostrar a docentes" : "Ocultar a docentes"}
            </button>
          )}
        </div>
      </div>

      {prueba?.abierto && (
        <p className="text-[#22C55E] break-all">
          Abierto en: {window.location.origin}/diagnostico
        </p>
      )}

      <div className="overflow-auto max-h-[65vh] border border-[#C9A86C] rounded-xl">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-[#0F5A3A]">
            <tr>
              {[
                "Estudiante",
                "Curso",
                "Puntaje",
                "Nivel",
                "Código",
                "Acciones",
              ].map((c) => (
                <th key={c} className="p-2 text-left">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {aspirantes.map((a) => {
              const usado = a.codigo && !codigos.some((c) => c.id === a.codigo);
              return (
                <tr key={a.id}>
                  <td className={celda}>
                    {a.nombre}
                    <span className="block text-xs opacity-70">{a.correo}</span>
                  </td>
                  <td className={celda}>
                    {a.curso} {a.paralelo}
                  </td>
                  <td className={celda}>
                    {puntaje(a)}
                    {a.calificadoPor && (
                      <span className="block text-xs opacity-70">
                        {a.calificadoPor}
                      </span>
                    )}
                  </td>
                  <td className={celda}>
                    <select
                      value={a.nivelId ?? ""}
                      disabled={usado}
                      onChange={(e) => asignar(a, e.target.value)}
                      className={campo}
                    >
                      <option value="">Sin nivel</option>
                      {niveles.map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.nombre}
                        </option>
                      ))}
                    </select>
                    {a.asignadoPor && (
                      <span className="block text-xs opacity-70">
                        {a.asignadoPor}
                      </span>
                    )}
                  </td>
                  <td className={`${celda} font-mono`}>
                    {usado ? (
                      <>
                        Ya ingresó
                        {esAdmin && (
                          <button
                            onClick={async () =>
                              (await preguntar(
                                "Primero elimina su usuario anterior en Gestión. ¿Generar otro código?",
                              )) && asignar(a, a.nivelId)
                            }
                            className={`${estilos({ color: "caqui", tamano: "chico" })} mt-1 flex! w-fit`}
                          >
                            <RefreshCw size={14} />
                            Nuevo código
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        {a.codigo ?? "—"}
                        {a.codigo && (
                          <a
                            href={enlaceCorreo(a)}
                            target="_blank"
                            rel="noreferrer"
                            className={`${estilos({ color: "verde", tamano: "chico" })} mt-1 flex! w-fit font-sans`}
                          >
                            <Mail size={14} />
                            Enviar por correo
                          </a>
                        )}
                      </>
                    )}
                  </td>
                  <td className={celda}>
                    <button
                      onClick={() => setRevisando(a)}
                      className={estilos({ color: "azul", tamano: "chico" })}
                    >
                      <Eye size={14} />
                      Revisar
                    </button>{" "}
                    <button
                      onClick={() => eliminar(a)}
                      className={`${estilos({ color: "rojo", tamano: "chico" })} ml-2`}
                    >
                      <Trash2 size={14} />
                      Eliminar
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {aspirantes.length === 0 && (
          <p className="p-4">Nadie ha rendido todavía.</p>
        )}
      </div>
    </div>
  );
}
