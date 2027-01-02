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
  Save,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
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
import { boton, campo, intentar, useColeccion, celda } from "../ui/Comunes";
import { exito, aviso, confirmar as preguntar } from "../ui/Alertas";
import { esquemaCorreo, validarConZod } from "../../utils/validaciones";
import Modal from "../ui/Modal";

export default function PanelDiagnostico() {
  const { usuario } = useAuth();
  const aspirantes = useColeccion("aspirantes");
  const codigos = useColeccion("codigos");
  const niveles = useColeccion("niveles");
  const [prueba, setPrueba] = useState(undefined);
  const [clave, setClave] = useState(null);
  const [editando, setEditando] = useState(false);
  const [revisando, setRevisando] = useState(null);
  const [editandoCorreo, setEditandoCorreo] = useState(null);
  const [correoTemp, setCorreoTemp] = useState("");

  const esAdmin =
    usuario.rol === "admin" ||
    (usuario.rol === "profesor" && usuario.gestor === true);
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

  function puntaje(a) {
    if (!prueba) return "—";
    const total =
      prueba.sobre || prueba.preguntas.reduce((s, p) => s + p.puntos, 0);
    const mostrar = (n) => `${Math.round(n * total * 10) / 100}/${total}`;

    if (a.nota !== undefined) return mostrar(a.nota);
    if (!clave) return "—";
    if (prueba.preguntas.some((p) => ["texto", "codigo"].includes(p.tipo)))
      return "Por calificar";
    const puntos = prueba.preguntas.map((p, i) =>
      a.respuestas[i] === clave[i] ? p.puntos : 0,
    );
    return mostrar(calcularNota(prueba.preguntas, puntos));
  }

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

  function abrirModalCorreo(a) {
    setEditandoCorreo(a);
    setCorreoTemp(a.correo ?? "");
  }

  function guardarCorreo(e) {
    e.preventDefault();
    if (!editandoCorreo) return;

    const res = validarConZod(esquemaCorreo, correoTemp);
    if (!res.ok) return aviso(res.error);

    intentar(async () => {
      await updateDoc(doc(db, "aspirantes", editandoCorreo.id), {
        correo: res.datos,
      });
      exito(res.datos ? "Correo actualizado" : "Correo eliminado");
      setEditandoCorreo(null);
    });
  }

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
      `&to=${encodeURIComponent(a.correo ?? "")}` +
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
            onClick={async () => {
              if (prueba?.abierto) {
                return aviso(
                  "Cierra el diagnóstico antes de editar las preguntas.",
                );
              }
              const sinCalificar = aspirantes.filter(
                (a) => a.nota === undefined,
              ).length;
              if (sinCalificar > 0) {
                return aviso(
                  `Aún faltan ${sinCalificar} diagnóstico(s) por calificar antes de editar.`,
                );
              }
              if (aspirantes.length > 0) {
                const seguir = await preguntar(
                  "Ya hay diagnósticos calificados. Sus puntajes guardados se conservarán, pero si vuelves a presionar 'Revisar' se compararán con las preguntas nuevas. ¿Seguro que quieres editar la prueba?",
                );
                if (!seguir) return;
              }
              setEditando(true);
            }}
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
                    <div className="flex items-center gap-1.5 text-xs opacity-70">
                      <span>{a.correo || "Sin correo"}</span>
                      <button
                        type="button"
                        onClick={() => abrirModalCorreo(a)}
                        title="Editar correo"
                        className="hover:opacity-100 cursor-pointer"
                      >
                        <Pencil size={12} />
                      </button>
                    </div>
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
                        {a.codigo && a.correo && (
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

      {editandoCorreo && (
        <Modal
          titulo={`Editar correo de ${editandoCorreo.nombre}`}
          alCerrar={() => setEditandoCorreo(null)}
        >
          <form
            onSubmit={guardarCorreo}
            noValidate
            className="flex flex-col gap-3"
          >
            <p className="text-sm opacity-70">
              Déjalo vacío si deseas borrar el correo guardado.
            </p>
            <input
              type="email"
              value={correoTemp}
              onChange={(e) => setCorreoTemp(e.target.value)}
              placeholder="Correo de Gmail"
              autoFocus
              className={campo}
            />
            <button type="submit" className={boton}>
              <Save size={16} /> Guardar correo
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
