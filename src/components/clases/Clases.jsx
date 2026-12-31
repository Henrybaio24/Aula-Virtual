import Boton, { estilos } from "../ui/Boton";
import {
  Pencil,
  LogIn,
  Megaphone,
  ClipboardList,
  FileCheck,
  BookOpen,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import Modal from "../ui/Modal";
import BotonVolver from "../ui/BotonVolver";
import {
  BotonesForm,
  RanuraContext,
  Rejilla,
  Tarjeta,
  campo,
  datosDe,
  enlace,
  intentar,
  fechaLocal,
} from "../ui/Comunes";
import Publicaciones from "./Publicaciones";
import Tareas from "../tareas/Tareas";
import Pruebas from "../pruebas/Pruebas";
import { confirmar as preguntar } from "../ui/Alertas";
import { exito } from "../ui/Alertas";

// "2026-12-25" -> "25/12/2026"
const verFecha = (f) => f.split("-").reverse().join("/");

export default function Clases() {
  const { usuario } = useAuth();
  const [clases, setClases] = useState([]);
  const [clase, setClase] = useState(() =>
    JSON.parse(sessionStorage.getItem("clase") ?? "null"),
  );
  const [pestana, setPestana] = useState(
    () => sessionStorage.getItem("pestana") ?? "Material",
  );

  useEffect(() => {
    sessionStorage.setItem("clase", JSON.stringify(clase));
    sessionStorage.setItem("pestana", pestana);
  }, [clase, pestana]);

  useEffect(() => {
    const abrirClase = (e) => {
      setClase(e.detail.clase);
      setPestana(e.detail.pestana);
    };
    window.addEventListener("abrir-clase", abrirClase);
    return () => window.removeEventListener("abrir-clase", abrirClase);
  }, []);

  const [ranura, setRanura] = useState(null);
  const [modal, setModal] = useState(null);
  const esProfe = usuario.rol === "profesor";
  const hoy = fechaLocal(new Date()).slice(0, 10);

  useEffect(
    () =>
      onSnapshot(
        query(
          collection(db, "clases"),
          where("nivelId", "==", usuario.nivelId),
        ),
        (s) =>
          setClases(
            s.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .sort((a, b) => a.creada - b.creada),
          ),
      ),
    [usuario.nivelId],
  );

  // Pruebas por revisar en cada clase (solo profesor)
  const [porRevisar, setPorRevisar] = useState({});

  useEffect(() => {
    if (!esProfe) return;
    let pruebas = [];
    let pendientes = [];
    const sumar = () => {
      const total = {};
      pendientes.forEach((r) => {
        const id = pruebas.find((p) => p.id === r.pruebaId)?.claseId;
        if (id) total[id] = (total[id] ?? 0) + 1;
      });
      setPorRevisar(total);
    };
    const delNivel = where("nivelId", "==", usuario.nivelId);
    const bajas = [
      onSnapshot(query(collection(db, "pruebas"), delNivel), (s) => {
        pruebas = s.docs.map((d) => ({ id: d.id, ...d.data() }));
        sumar();
      }),
      onSnapshot(
        query(
          collection(db, "resultadosPruebas"),
          delNivel,
          where("estado", "==", "pendiente_revision"),
        ),
        (s) => {
          pendientes = s.docs.map((d) => d.data());
          sumar();
        },
      ),
    ];
    return () => bajas.forEach((baja) => baja());
  }, [esProfe, usuario.nivelId]);

  function guardar(e) {
    e.preventDefault();
    const d = datosDe(e);
    if (d.fin < d.inicio) {
      alert("La fecha de fin no puede ser antes de la fecha de inicio");
      return;
    }
    intentar(async () => {
      if (modal.item) await updateDoc(doc(db, "clases", modal.item.id), d);
      else
        await addDoc(collection(db, "clases"), {
          ...d,
          nivelId: usuario.nivelId,
          creada: Date.now(),
        });
      exito("Guardado correctamente");
      setModal(null);
    });
  }

  function eliminar() {
    intentar(async () => {
      if (
        !(await estaVacia(modal.item.id)) ||
        !(await preguntar(`¿Eliminar "${modal.item.titulo}"?`, {
          peligro: true,
        }))
      )
        return;
      await deleteDoc(doc(db, "clases", modal.item.id));
      exito("Eliminado correctamente");
      setModal(null);
    });
  }

  async function estaVacia(id) {
    for (const nombre of ["avisos", "material", "tareas", "pruebas"]) {
      const s = await getDocs(
        query(collection(db, nombre), where("nivelId", "==", usuario.nivelId)),
      );
      if (s.docs.some((d) => d.data().claseId === id)) {
        alert(
          "Primero elimina los avisos, material, tareas y pruebas de esta clase",
        );
        return false;
      }
    }
    return true;
  }

  if (!clase)
    return (
      <div className="w-full max-w-none! flex flex-col gap-3">
        <div className="flex flex-wrap justify-between items-center gap-3 px-4">
          <h2 className="text-2xl">Mis clases</h2>
          {/* Aquí sube el botón "Nueva clase" (solo profesor) */}
          <div ref={setRanura} />
        </div>
        <RanuraContext.Provider value={ranura}>
          <Rejilla
            items={clases}
            nuevo={esProfe && "Nueva clase"}
            alCrear={() => setModal({})}
          >
            {(c) => (
              <Tarjeta
                key={c.id}
                titulo={c.titulo}
                pie={
                  c.inicio &&
                  c.fin &&
                  `Inicia: ${verFecha(c.inicio)} · Termina: ${verFecha(c.fin)}`
                }
              >
                {porRevisar[c.id] > 0 && (
                  <button
                    onClick={() => {
                      setPestana("Pruebas");
                      setClase(c);
                    }}
                    className="w-full text-left font-bold text-red-400 cursor-pointer hover:underline"
                  >
                    ● {porRevisar[c.id]} por revisar en Pruebas
                  </button>
                )}
                {!esProfe && c.inicio > hoy ? (
                  <span className="text-[#C9A86C] font-bold">
                    🔒 Se abre el {verFecha(c.inicio)}
                  </span>
                ) : (
                  <button onClick={() => setClase(c)} className={estilos()}>
                    <LogIn size={16} />
                    Entrar
                  </button>
                )}
                {esProfe && (
                  <button
                    onClick={() => setModal({ item: c })}
                    className={estilos({ color: "caqui", tamano: "chico" })}
                  >
                    <Pencil size={14} />
                    Editar
                  </button>
                )}
              </Tarjeta>
            )}
          </Rejilla>
        </RanuraContext.Provider>
        {modal && (
          <Modal
            titulo={modal.item ? "Editar clase" : "Nueva clase"}
            alCerrar={() => setModal(null)}
          >
            <form onSubmit={guardar} className="flex flex-col gap-3">
              <input
                name="titulo"
                placeholder="Ej: Clase 1 - Variables"
                required
                autoFocus
                maxLength={80}
                defaultValue={modal.item?.titulo}
                className={campo}
              />
              <label className="flex flex-col gap-1 text-sm">
                Fecha de inicio
                <input
                  type="date"
                  name="inicio"
                  required
                  defaultValue={modal.item?.inicio}
                  className={campo}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Fecha de fin
                <input
                  type="date"
                  name="fin"
                  required
                  defaultValue={modal.item?.fin}
                  className={campo}
                />
              </label>
              <BotonesForm alEliminar={modal.item && eliminar} />
            </form>
          </Modal>
        )}
      </div>
    );

  const vistas = {
    Avisos: <Publicaciones tipo="avisos" claseId={clase.id} />,
    Material: <Publicaciones tipo="material" claseId={clase.id} />,
    Tareas: <Tareas claseId={clase.id} />,
    Pruebas: <Pruebas claseId={clase.id} />,
  };

  return (
    <div key={clase.id} className="w-full max-w-none! flex flex-col gap-4">
      {/* Franja de arriba: volver | título y pestañas | crear */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-[12rem_minmax(0,1fr)_12rem] items-start gap-3 px-4">
        <div className="justify-self-start whitespace-nowrap">
          <BotonVolver texto="Volver a clases" onClick={() => setClase(null)} />
        </div>

        <div className="min-w-0 flex flex-col items-center gap-3">
          <h2 className="w-full text-2xl text-center break-words">
            {clase.titulo}
          </h2>
          <div className="flex flex-wrap justify-center gap-2">
            {Object.keys(vistas).map((n) => (
              <Boton
                key={n}
                color={pestana === n ? "principal" : "caqui"}
                onClick={() => setPestana(n)}
              >
                {{
                  Avisos: <Megaphone size={16} />,
                  Tareas: <ClipboardList size={16} />,
                  Pruebas: <FileCheck size={16} />,
                }[n] ?? <BookOpen size={16} />}
                {n}
                {n === "Pruebas" && porRevisar[clase.id] > 0 && (
                  <span className="min-w-5 px-1 rounded-full bg-red-600 text-white text-xs font-bold leading-5">
                    {porRevisar[clase.id]}
                  </span>
                )}
              </Boton>
            ))}
          </div>
        </div>

        {/* Aquí sube el botón de crear (solo lo ve el profesor) */}
        <div
          ref={setRanura}
          className="flex justify-center lg:justify-end whitespace-nowrap"
        />
      </div>

      {Object.entries(vistas).map(([n, vista]) => (
        <RanuraContext.Provider key={n} value={pestana === n ? ranura : null}>
          <div hidden={pestana !== n} className="w-full">
            {vista}
          </div>
        </RanuraContext.Provider>
      ))}
    </div>
  );
}
