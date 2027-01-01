import { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Pencil,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { campo, datosDe, enlace, intentar } from "../ui/Comunes";
import { estilos } from "../ui/Boton";
import { aviso, confirmar, exito } from "../ui/Alertas";
import { entregarTarea, quitarEntrega, Companeros } from "../grupos/Grupal";
import { useEscala } from "../notas/escala";
import {
  esquemaEnlaceObligatorio,
  validarConZod,
} from "../../utils/validaciones";

export default function MiEntrega({ tarea, mia, vencida }) {
  const { usuario } = useAuth();
  const { escala, convertir } = useEscala();
  const [editando, setEditando] = useState(false);
  const abierta = !vencida && !mia?.calificado;
  const enviada = Boolean(mia?.enlace);
  const bloqueado = enviada && !editando;
  const fecha = mia?.fechaEntrega
    ?.toDate()
    .toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "short" });

  function enviar(e) {
    e.preventDefault();
    const res = validarConZod(esquemaEnlaceObligatorio, datosDe(e).url ?? "");
    if (!res.ok) return aviso(res.error, "error");

    intentar(async () => {
      await entregarTarea(tarea, usuario, res.datos);
      setEditando(false);
      exito("Tarea entregada correctamente");
    });
  }

  async function eliminar() {
    if (!(await confirmar("¿Eliminar tu entrega?", { peligro: true }))) return;
    intentar(async () => {
      await quitarEntrega(tarea, usuario);
      setEditando(false);
      exito("Entrega eliminada");
    });
  }

  const boton = (color) =>
    `${estilos({ color, tamano: "chico" })} justify-center`;

  return (
    <>
      <h3 className="font-bold">Tu entrega</h3>
      <Companeros tarea={tarea} />

      {enviada ? (
        <div className="flex flex-col gap-1 text-sm">
          <p className="flex items-center gap-2">
            <CheckCircle2 size={18} className="text-[#22C55E]" /> Enviada:{" "}
            {fecha}
          </p>
          <a
            href={mia.enlace}
            target="_blank"
            rel="noreferrer"
            className={`${enlace} flex items-center gap-2`}
          >
            <ExternalLink size={16} /> Ver mi entrega
          </a>
        </div>
      ) : (
        <p className="text-sm opacity-70">
          {vencida ? "No enviaste esta tarea." : "Todavía no has enviado nada."}
        </p>
      )}

      {mia?.calificado && (
        <div className="bg-[#121212] rounded-xl p-4 text-center">
          <p className="text-4xl font-bold text-[#22C55E]">
            {convertir(mia.nota)}
            <span className="text-lg">/{escala}</span>
          </p>
          {mia.comentarioProfesor && (
            <p className="text-sm mt-2">{mia.comentarioProfesor}</p>
          )}
        </div>
      )}

      {abierta && (
        <form onSubmit={enviar} noValidate className="flex flex-col gap-2">
          <input
            key={`${mia?.enlace}-${editando}`}
            name="url"
            type="url"
            readOnly={bloqueado}
            defaultValue={mia?.enlace ?? ""}
            placeholder="Pega el enlace de Drive o GitHub"
            className={`${campo} ${bloqueado ? "opacity-50 cursor-not-allowed" : ""}`}
          />
          {!bloqueado && (
            <button className={boton("verde")}>
              {enviada ? <Save size={14} /> : <Upload size={14} />}
              {enviada ? "Guardar cambios" : "Entregar tarea"}
            </button>
          )}
          {editando && (
            <button
              type="button"
              onClick={() => setEditando(false)}
              className={boton("caqui")}
            >
              <X size={14} /> Cancelar
            </button>
          )}
          {bloqueado && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setEditando(true)}
                className={boton("caqui")}
              >
                <Pencil size={14} /> Editar
              </button>
              <button
                type="button"
                onClick={eliminar}
                className={boton("rojo")}
              >
                <Trash2 size={14} /> Eliminar
              </button>
            </div>
          )}
          <p className="text-xs opacity-70">
            En Drive, comparte el archivo con el correo de tu profesor.
          </p>
        </form>
      )}
    </>
  );
}
