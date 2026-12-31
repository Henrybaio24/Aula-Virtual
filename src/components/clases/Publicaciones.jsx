import { estilos } from "../ui/Boton";
import { ExternalLink, Pencil } from "lucide-react";
import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import Modal from "../ui/Modal";
import PantallaCompleta from "../ui/PantallaCompleta";
import VistaPrevia, { Miniatura } from "./VistaPrevia";
import {
  BotonesForm,
  Rejilla,
  Tarjeta,
  campo,
  datosDe,
  enlace,
  intentar,
} from "../ui/Comunes";
import { confirmar as preguntar } from "../ui/Alertas";
import { exito } from "../ui/Alertas";
import ListaAvisos, { VistaAviso } from "./Avisos";

export default function Publicaciones({ tipo, claseId }) {
  const { usuario } = useAuth();
  const [lista, setLista] = useState([]);
  const [modal, setModal] = useState(null); // { modo: "ver" | "editar" | "nuevo", item }
  const esAviso = tipo === "avisos";
  const esAdmin = usuario.rol === "admin";
  const puedePublicar =
    esAviso && !claseId ? esAdmin : usuario.rol === "profesor";
  const nombre = esAviso ? "aviso" : "material";
  const cerrar = () => setModal(null);

  useEffect(() => {
    const ref = collection(db, tipo);
    const q = esAdmin
      ? ref
      : query(
          ref,
          where(
            "nivelId",
            "in",
            esAviso ? [usuario.nivelId, "todos"] : [usuario.nivelId],
          ),
        );
    return onSnapshot(q, (s) =>
      setLista(
        s.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.fecha?.seconds ?? 0) - (a.fecha?.seconds ?? 0)),
      ),
    );
  }, [tipo, usuario.nivelId, esAdmin, esAviso]);

  const visibles = lista.filter((p) =>
    claseId
      ? p.claseId === claseId || (esAviso && p.nivelId === "todos")
      : p.nivelId === "todos",
  );

  const esMio = (p) =>
    puedePublicar && (esAdmin || p.autorId === usuario.correo);

  function guardar(e) {
    e.preventDefault();
    const d = datosDe(e);
    if (!esAviso && !d.enlace.startsWith("https://"))
      return alert("El enlace debe empezar con https://");
    intentar(async () => {
      if (modal.item) await updateDoc(doc(db, tipo, modal.item.id), d);
      else
        await addDoc(collection(db, tipo), {
          ...d,
          ...(claseId && { claseId }),
          nivelId: esAdmin ? "todos" : usuario.nivelId,
          autorId: usuario.correo,
          autorNombre: usuario.nombre,
          fecha: serverTimestamp(),
        });
      exito("Guardado correctamente");
      cerrar();
    });
  }

  async function eliminar() {
    if (
      !(await preguntar(`¿Eliminar "${modal.item.titulo}"?`, { peligro: true }))
    )
      return;
    intentar(async () => {
      await deleteDoc(doc(db, tipo, modal.item.id));
      exito("Eliminado correctamente");
      cerrar();
    });
  }

  return (
    <div className="w-full">
      {esAviso ? (
        <ListaAvisos
          lista={lista}
          claseId={claseId}
          nuevo={puedePublicar && "Nuevo aviso"}
          alCrear={() => setModal({ modo: "nuevo" })}
          alVer={(p) => setModal({ modo: "ver", item: p })}
          alEditar={(p) => setModal({ modo: "editar", item: p })}
          esMio={esMio}
        />
      ) : (
        <Rejilla
          items={visibles}
          nuevo={puedePublicar && `Nuevo ${nombre}`}
          alCrear={() => setModal({ modo: "nuevo" })}
        >
          {(p) => (
            <Tarjeta
              key={p.id}
              titulo={p.titulo}
              texto={p.contenido}
              imagen={
                p.enlace && (
                  <Miniatura
                    url={p.enlace}
                    titulo={p.titulo}
                    alAbrir={() => setModal({ modo: "ver", item: p })}
                  />
                )
              }
              pie={[
                p.nivelId === "todos" && "📢 General",
                p.autorNombre,
                p.fecha?.toDate().toLocaleDateString("es-EC"),
              ]
                .filter(Boolean)
                .join(" · ")}
              alAbrir={() => setModal({ modo: "ver", item: p })}
            >
              {p.enlace && (
                <a
                  href={p.enlace}
                  target="_blank"
                  rel="noreferrer"
                  className={enlace}
                >
                  <ExternalLink size={14} />
                  Abrir enlace
                </a>
              )}
              {esMio(p) && (
                <button
                  onClick={() => setModal({ modo: "editar", item: p })}
                  className={estilos({ color: "caqui", tamano: "chico" })}
                >
                  <Pencil size={14} />
                  Editar
                </button>
              )}
            </Tarjeta>
          )}
        </Rejilla>
      )}
      {modal?.modo === "ver" && esAviso && (
        <VistaAviso aviso={modal.item} alCerrar={cerrar} />
      )}
      {modal?.modo === "ver" && !esAviso && (
        <PantallaCompleta ancho="max-w-5xl" alVolver={cerrar}>
          <h2 className="text-2xl font-bold break-words">
            {modal.item.titulo}
          </h2>
          <p className="whitespace-pre-line break-words">
            {modal.item.contenido}
          </p>
          {modal.item.enlace && (
            <>
              <VistaPrevia url={modal.item.enlace} titulo={modal.item.titulo} />
              <a
                href={modal.item.enlace}
                target="_blank"
                rel="noreferrer"
                className={enlace}
              >
                <ExternalLink size={14} />
                Abrir en otra pestaña
              </a>
            </>
          )}
        </PantallaCompleta>
      )}

      {(modal?.modo === "nuevo" || modal?.modo === "editar") && (
        <Modal
          titulo={`${modal.item ? "Editar" : "Nuevo"} ${nombre}`}
          alCerrar={cerrar}
        >
          <form onSubmit={guardar} className="flex flex-col gap-3">
            <input
              name="titulo"
              placeholder="Título"
              required
              defaultValue={modal.item?.titulo}
              className={campo}
            />
            <textarea
              name="contenido"
              rows="6"
              placeholder="Descripción"
              required
              defaultValue={modal.item?.contenido}
              className={campo}
            />
            {!esAviso && (
              <input
                name="enlace"
                type="url"
                placeholder="Enlace de Drive o YouTube"
                required
                defaultValue={modal.item?.enlace}
                className={campo}
              />
            )}
            <BotonesForm alEliminar={modal.item && eliminar} />
          </form>
        </Modal>
      )}
    </div>
  );
}
