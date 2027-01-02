import { FileSpreadsheet, FileDown, Play, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  writeBatch,
  setDoc,
} from "firebase/firestore";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import { descargarExcel } from "../notas/reportes";
import { aviso, confirmar as preguntar } from "../ui/Alertas";
import {
  boton,
  campo,
  celdaBase as celda,
  datosDe,
  fechaLocal,
  intentar,
} from "../ui/Comunes";
import { promediarNotas, convertirNota } from "../notas/escala";
import {
  esquemaPeriodoInicio,
  esquemaPeriodoCierre,
  validarConZod,
} from "../../utils/validaciones";
import { faltas } from "../notas/faltas";

const leer = async (nombre) =>
  (await getDocs(collection(db, nombre))).docs.map((d) => ({
    id: d.id,
    ...d.data(),
  }));

const columnas = [
  "Estudiante",
  "Curso",
  "Especialidad",
  "Calificadas",
  "Promedio",
  "Faltas",
  "Atrasos",
  "Justif.",
  "Asistencia",
];
const filaDe = (e) => [
  e.nombre,
  e.curso,
  e.especialidad,
  e.calificadas,
  `${e.promedio}/${e.escala}`,
  e.faltas,
  e.atrasos,
  e.justificados,
  e.asistencia,
];

export default function Periodos() {
  const { usuario } = useAuth();
  const [cerrados, setCerrados] = useState([]);
  const [actual, setActual] = useState(undefined);
  const [elegido, setElegido] = useState("");
  const [cerrando, setCerrando] = useState(false);
  const hoy = fechaLocal(new Date()).slice(0, 10);

  const cargar = () =>
    intentar(async () => {
      setCerrados(await leer("historico"));
      setActual((await getDoc(doc(db, "periodo", "actual"))).data() ?? null);
    });
  useEffect(() => {
    cargar();
  }, []);

  async function cerrar(e) {
    e.preventDefault();
    const res = validarConZod(esquemaPeriodoCierre, datosDe(e));
    if (!res.ok) return aviso(res.error);
    const { nombre: id, inicio, fin } = res.datos;
    const repetido = cerrados.some((c) => c.periodo === id);
    if (
      !(await preguntar(
        repetido
          ? `El periodo ${id} ya está cerrado. ¿Reemplazar su resumen?`
          : `¿Cerrar el periodo ${id}? No se borra ningún dato.`,
      ))
    )
      return;
    setCerrando(true);
    intentar(async () => {
      const [
        usuarios,
        niveles,
        tareas,
        pruebas,
        entregas,
        resultados,
        dias,
        configs,
      ] = await Promise.all(
        [
          "usuarios",
          "niveles",
          "tareas",
          "pruebas",
          "entregasTareas",
          "resultadosPruebas",
          "asistencias",
          "configuracion",
        ].map(leer),
      );
      const enRango = (f) => {
        if (!f?.toDate) return true;
        const d = fechaLocal(f.toDate()).slice(0, 10);
        return d >= inicio && d <= fin;
      };
      // Misma fecha que muestra la columna "Fecha" en Notas
      const actividades = new Map(
        [...tareas, ...pruebas]
          .filter((a) => enRango(a.creada ?? a.abre ?? a.fechaLimite))
          .map((a) => [a.id, a]),
      );
      const notas = [
        ...entregas.map((x) => ({ ...x, actividad: x.tareaId })),
        ...resultados.map((x) => ({ ...x, actividad: x.pruebaId })),
      ].filter(
        (x) => typeof x.nota === "number" && actividades.has(x.actividad),
      );

      const lote = writeBatch(db);
      niveles.forEach((n) => {
        const config = {
          escala: 10,
          decimales: 2,
          pesoFormativas: 70,
          ...configs.find((c) => c.id === n.id),
        };
        const delNivel = usuarios.filter((u) => u.nivelId === n.id);
        const f = faltas({
          tareas: tareas.filter(
            (t) => t.nivelId === n.id && actividades.has(t.id),
          ),
          pruebas: pruebas.filter(
            (p) => p.nivelId === n.id && actividades.has(p.id),
          ),
          entregas,
          resultados,
          estudiantes: delNivel
            .filter((u) => u.rol === "estudiante")
            .map((u) => ({ ...u, correo: u.id })),
        });
        const notasNivel = [
          ...notas,
          ...f.tareas.map((x) => ({ ...x, actividad: x.tareaId })),
          ...f.pruebas.map((x) => ({ ...x, actividad: x.pruebaId })),
        ];
        const estudiantes = delNivel
          .filter((u) => u.rol === "estudiante")
          .sort((a, b) => a.nombre.localeCompare(b.nombre))
          .map((u) => {
            const propias = notasNivel
              .filter((x) => x.estudianteId === u.id)
              .map((x) => ({
                nota: x.nota,
                categoria: actividades.get(x.actividad).categoria,
              }));
            const marcas = dias
              .filter(
                (d) =>
                  d.nivelId === n.id && d.fecha >= inicio && d.fecha <= fin,
              )
              .map((d) => d.registros[u.id])
              .filter(Boolean);
            const contar = (m) => marcas.filter((x) => x === m).length;
            return {
              nombre: u.nombre,
              correo: u.id,
              curso: `${u.curso ?? ""} ${u.paralelo ?? ""}`.trim(),
              especialidad: u.especialidad || "—",
              calificadas: propias.length,
              promedio: convertirNota(
                promediarNotas(propias, config.pesoFormativas),
                config,
              ),
              escala: config.escala,
              faltas: contar("F"),
              atrasos: contar("A"),
              justificados: contar("J"),
              asistencia: marcas.length
                ? `${Math.round(((marcas.length - contar("F")) / marcas.length) * 100)}%`
                : "—",
            };
          });
        if (!estudiantes.length) return;
        lote.set(doc(db, "historico", `${id}_${n.id}`), {
          periodo: id,
          nivel: n.nombre,
          inicio,
          fin,
          estudiantes,
          docentes: delNivel
            .filter((u) => u.rol === "profesor" && u.activo)
            .map((u) => u.nombre),
          cerradoPor: usuario.nombre,
          fecha: serverTimestamp(),
        });
      });
      lote.set(doc(db, "periodo", "actual"), { nombre: id, inicio, fin });
      await lote.commit();
      await cargar();
      aviso("Periodo cerrado correctamente", "exito");
    }).finally(() => setCerrando(false));
  }

  async function iniciar(e) {
    e.preventDefault();
    const res = validarConZod(esquemaPeriodoInicio, datosDe(e));
    if (!res.ok) return aviso(res.error);
    const { nombre: id, inicio } = res.datos;
    if (cerrados.some((c) => c.periodo === id))
      return aviso("Ese periodo ya está cerrado, usa otro nombre");
    if (
      !(await preguntar(
        `¿Iniciar ${id}? Notas y asistencia empezarán desde esa fecha.`,
      ))
    )
      return;
    intentar(async () => {
      await setDoc(doc(db, "periodo", "actual"), { nombre: id, inicio });
      await cargar();
      aviso("Nuevo periodo iniciado", "exito");
    });
  }

  const periodos = [...new Set(cerrados.map((c) => c.periodo))]
    .sort()
    .reverse();
  const ver = cerrados
    .filter((c) => c.periodo === elegido)
    .sort((a, b) => a.nivel.localeCompare(b.nivel, "es", { numeric: true }));

  function pdf() {
    const d = new jsPDF({ orientation: "landscape" });
    const ancho = d.internal.pageSize.getWidth();
    const alto = d.internal.pageSize.getHeight();
    ver.forEach((n, i) => {
      if (i) d.addPage();
      d.setFontSize(13).text(
        "UNIDAD EDUCATIVA FISCAL BENITO JUÁREZ",
        ancho / 2,
        14,
        {
          align: "center",
        },
      );
      d.setFontSize(11).text(
        `Club de Programación · Periodo ${n.periodo} · ${n.nivel}`,
        ancho / 2,
        21,
        { align: "center" },
      );
      autoTable(d, {
        startY: 27,
        head: [columnas],
        body: n.estudiantes.map(filaDe),
        theme: "grid",
        headStyles: { fillColor: [15, 90, 58] },
        styles: { fontSize: 8 },
      });
      // Firmas de todos los docentes del nivel, centradas
      let y = d.lastAutoTable.finalY;
      for (let k = 0; k < n.docentes.length; k += 3) {
        const grupo = n.docentes.slice(k, k + 3);
        y += 28;
        if (y + 12 > alto) {
          d.addPage();
          y = 35;
        }
        grupo.forEach((nombre, j) => {
          const x = (ancho / (grupo.length + 1)) * (j + 1);
          d.line(x - 30, y, x + 30, y);
          d.setFontSize(9).text(nombre, x, y + 5, { align: "center" });
          d.text("Docente", x, y + 10, { align: "center" });
        });
        y += 10;
      }
    });
    d.save(`historico-${elegido}.pdf`);
  }

  const excel = () =>
    descargarExcel(
      `historico-${elegido}`,
      ["Periodo", "Nivel", ...columnas],
      ver.flatMap((n) =>
        n.estudiantes.map((e) => [n.periodo, n.nivel, ...filaDe(e)]),
      ),
    );

  if (actual === undefined) return <p className="px-4">Cargando...</p>;

  return (
    <div className="w-full max-w-none! px-4 flex flex-col gap-4">
      <form
        onSubmit={cerrar}
        noValidate
        className="border border-[#C9A86C] rounded-xl p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end"
      >
        {[
          [
            "nombre",
            "Periodo lectivo",
            "text",
            actual?.nombre ?? "2026 - 2027",
          ],
          ["inicio", "Inicio", "date", actual?.inicio],
          ["fin", "Fin", "date", actual?.fin ?? hoy],
        ].map(([name, texto, type, valor]) => (
          <label key={name} className="text-sm">
            {texto}
            <input
              name={name}
              type={type}
              defaultValue={valor}
              className={campo}
            />
          </label>
        ))}
        <button disabled={cerrando} className={`${boton} disabled:opacity-50`}>
          <Lock size={16} />
          {cerrando ? "Cerrando..." : "Cerrar periodo"}
        </button>
      </form>

      <form
        onSubmit={iniciar}
        noValidate
        className="flex flex-wrap items-end gap-3"
      >
        <label className="text-sm">
          Nuevo periodo
          <input name="nombre" placeholder="2027 - 2028" className={campo} />
        </label>
        <label className="text-sm">
          Empieza
          <input name="inicio" type="date" className={campo} />
        </label>
        <button className={boton}>
          <Play size={16} /> Iniciar periodo
        </button>
      </form>

      <h2 className="text-2xl">Histórico</h2>
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={elegido}
          onChange={(e) => setElegido(e.target.value)}
          className={`${campo} sm:max-w-xs`}
        >
          <option value="">Elige un periodo cerrado</option>
          {periodos.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <button
          onClick={pdf}
          disabled={!ver.length}
          className={`${boton} disabled:opacity-50`}
        >
          <FileDown size={16} />
          Descargar PDF
        </button>
        <button
          onClick={excel}
          disabled={!ver.length}
          className={`${boton} disabled:opacity-50`}
        >
          <FileSpreadsheet size={16} />
          Descargar para Excel
        </button>
      </div>

      {ver.map((n) => (
        <section key={n.id} className="flex flex-col gap-2">
          <h3 className="font-bold text-[#22C55E]">{n.nivel}</h3>
          <div className="overflow-auto max-h-[50vh] border border-[#C9A86C] rounded-xl">
            <table className="w-full text-sm text-left">
              <thead className="sticky top-0 bg-[#0F5A3A]">
                <tr>
                  {columnas.map((c) => (
                    <th key={c} className="p-2">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {n.estudiantes.map((e) => (
                  <tr key={e.correo}>
                    {filaDe(e).map((v, i) => (
                      <td key={i} className={celda}>
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
