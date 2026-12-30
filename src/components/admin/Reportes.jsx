import { FileSpreadsheet, FileDown } from "lucide-react";
import { useEffect, useState } from "react";
import { collection, onSnapshot, doc, getDoc } from "firebase/firestore";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";
import { boton, campo, fechaLocal } from "../ui/Comunes";
import { cargarLogo, descargarExcel } from "../notas/reportes";

// Primero básica (8vo, 9no, 10mo) y después bachillerato (1ro, 2do, 3ro)
const peso = (curso = "") =>
  (/bach|bgu/i.test(curso) ? 100 : 0) + (parseInt(curso, 10) || 0);
const ordenar = (a, b) =>
  peso(a.curso) - peso(b.curso) ||
  (a.paralelo ?? "").localeCompare(b.paralelo ?? "") ||
  a.nombre.localeCompare(b.nombre);
const grupoDe = (u) => `${u.curso ?? "Sin curso"} "${u.paralelo ?? "-"}"`;

function encabezado(doc, logo, titulo, periodo, detalle) {
  const ancho = doc.internal.pageSize.getWidth();
  // Banda verde con línea caqui
  doc.setFillColor(15, 90, 58).rect(0, 0, ancho, 36, "F");
  doc.setFillColor(201, 168, 108).rect(0, 36, ancho, 2, "F");
  // Logo dentro de un círculo crema
  doc.setFillColor(247, 233, 204).circle(27, 18, 14, "F");
  if (logo) doc.addImage(logo, "PNG", 16, 7, 22, 22);
  doc
    .setTextColor(255)
    .setFont("helvetica", "bold")
    .setFontSize(14)
    .text("UNIDAD EDUCATIVA FISCAL BENITO JUÁREZ", 47, 15);
  doc
    .setTextColor(247, 233, 204)
    .setFontSize(11)
    .text("Club de Programación", 47, 22);
  doc
    .setFont("helvetica", "normal")
    .setFontSize(8)
    .text("Aprender • Crear • Innovar", 47, 28);
  // Título del reporte y datos
  doc
    .setTextColor(15, 90, 58)
    .setFont("helvetica", "bold")
    .setFontSize(13)
    .text(titulo.toUpperCase(), ancho / 2, 48, { align: "center" });
  doc.setFillColor(247, 233, 204).roundedRect(14, 53, ancho - 28, 9, 2, 2, "F");
  doc
    .setTextColor(30)
    .setFont("helvetica", "normal")
    .setFontSize(9)
    .text(`Periodo lectivo: ${periodo}`, 18, 59)
    .text(
      `Fecha de emisión: ${new Date().toLocaleDateString("es-EC")}`,
      ancho - 18,
      59,
      { align: "right" },
    );
  if (detalle) doc.text(detalle, 14, 68);
}

export default function Reportes() {
  const { usuario } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [niveles, setNiveles] = useState([]);
  const [asistencias, setAsistencias] = useState([]);
  const [tipo, setTipo] = useState("estudiante");
  const [filtro, setFiltro] = useState({
    nivelId: "",
    curso: "",
    paralelo: "",
  });
  const [periodo, setPeriodo] = useState("2026 - 2027");
  const [mesRep, setMesRep] = useState(fechaLocal(new Date()).slice(0, 7));
  const nombreMes = new Date(`${mesRep}-01T00:00`).toLocaleDateString("es-EC", {
    month: "long",
    year: "numeric",
  });
  const esAsistencia = tipo === "asistencia";
  const esEstudiante = tipo !== "profesor";

  useEffect(() => {
    getDoc(doc(db, "periodo", "actual")).then((s) => {
      if (s.exists()) setPeriodo(s.data().nombre);
    });
  }, []);

  useEffect(() => {
    const leer = (nombre, guardar) =>
      onSnapshot(collection(db, nombre), (s) =>
        guardar(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
      );
    const a = leer("usuarios", setUsuarios);
    const b = leer("niveles", setNiveles);
    const c = leer("asistencias", setAsistencias);
    return () => {
      a();
      b();
      c();
    };
  }, []);

  const nivel = (id) => niveles.find((n) => n.id === id)?.nombre ?? "—";
  const rolBuscado = esEstudiante ? "estudiante" : "profesor";
  const personas = usuarios.filter((u) => u.rol === rolBuscado && u.activo);
  const opciones = (dato) => [
    ...new Set(personas.map((u) => u[dato]).filter(Boolean)),
  ];
  const lista = personas
    .filter((u) => !filtro.nivelId || u.nivelId === filtro.nivelId)
    .filter((u) => !esEstudiante || !filtro.curso || u.curso === filtro.curso)
    .filter(
      (u) =>
        !esEstudiante || !filtro.paralelo || u.paralelo === filtro.paralelo,
    )
    .sort(esEstudiante ? ordenar : (a, b) => a.nombre.localeCompare(b.nombre));

  const dias = asistencias.filter(
    (d) =>
      (!filtro.nivelId || d.nivelId === filtro.nivelId) &&
      d.fecha.startsWith(mesRep),
  );
  const fechas = [...new Set(dias.map((d) => d.fecha))].sort();
  const porFecha = (correo) => {
    const marcas = fechas.map(
      (f) =>
        dias.find((d) => d.fecha === f && d.registros[correo])?.registros[
          correo
        ] ?? "—",
    );
    const contar = (e) => marcas.filter((m) => m === e).length;
    const total = marcas.filter((m) => m !== "—").length;
    const pct = total
      ? `${Math.round(((total - contar("F")) / total) * 100)}%`
      : "—";
    return [...marcas, contar("F"), contar("A"), contar("J"), pct];
  };

  const columnas = esAsistencia
    ? [
        "N.º",
        "Estudiante",
        ...fechas.map((f) => f.split("-").reverse().join("/")),
        "Faltas",
        "Atrasos",
        "Justif.",
        "Asistencia",
      ]
    : esEstudiante
      ? ["N.º", "Estudiante", "Correo", "Especialidad", "Nivel del club"]
      : ["N.º", "Docente", "Correo", "Nivel del club"];
  const fila = (u, i) =>
    esAsistencia
      ? [i + 1, u.nombre, ...porFecha(u.correo)]
      : esEstudiante
        ? [i + 1, u.nombre, u.correo, u.especialidad || "—", nivel(u.nivelId)]
        : [i + 1, u.nombre, u.correo, nivel(u.nivelId)];

  const titulo = esAsistencia
    ? `Reporte de asistencia - ${nombreMes}`
    : esEstudiante
      ? "Nómina de estudiantes inscritos"
      : "Nómina de docentes";
  const detalle = [
    filtro.nivelId && `Nivel: ${nivel(filtro.nivelId)}`,
    esEstudiante && filtro.curso && `Curso: ${filtro.curso}`,
    esEstudiante && filtro.paralelo && `Paralelo: ${filtro.paralelo}`,
  ]
    .filter(Boolean)
    .join("   ");

  async function pdf() {
    const doc = new jsPDF({
      orientation: esAsistencia ? "landscape" : "portrait",
    });
    const logo = await cargarLogo();
    encabezado(doc, logo, titulo, periodo, detalle);

    // En estudiantes, una fila de título por cada curso y paralelo
    const cuerpo = [];
    lista.forEach((u, i) => {
      if (esEstudiante && (i === 0 || grupoDe(u) !== grupoDe(lista[i - 1]))) {
        const total = lista.filter((x) => grupoDe(x) === grupoDe(u)).length;
        cuerpo.push([
          {
            content: `${grupoDe(u)}`,
            colSpan: columnas.length,
            styles: { fillColor: [247, 233, 204], fontStyle: "bold" },
          },
        ]);
      }
      cuerpo.push(fila(u, i));
    });

    autoTable(doc, {
      startY: 72,
      // En el PDF las fechas van sin el año
      head: [columnas.map((c) => c.replace(/^(\d{2}\/\d{2})\/\d{4}$/, "$1"))],
      body: cuerpo,
      theme: "grid",
      headStyles: { fillColor: [15, 90, 58], textColor: 255 },
      styles: {
        fontSize: esAsistencia ? 7 : 8,
        cellPadding: esAsistencia ? 1.2 : 1.8,
        halign: esAsistencia ? "center" : "left",
        lineColor: [120, 120, 120],
        lineWidth: 0.2,
        textColor: 20,
      },
      columnStyles: {
        0: { cellWidth: 9, halign: "center" },
        1: esAsistencia ? { cellWidth: 38, halign: "left" } : {},
      },
    });

    // Firman los docentes de los niveles que salen en el reporte
    const nivelesLista = new Set(lista.map((u) => u.nivelId));
    const docentes = usuarios
      .filter(
        (u) => u.rol === "profesor" && u.activo && nivelesLista.has(u.nivelId),
      )
      .map((u) => u.nombre);
    const firmas = docentes.length ? docentes : [usuario.nombre];

    const ancho = doc.internal.pageSize.getWidth();
    const alto = doc.internal.pageSize.getHeight();
    let y = doc.lastAutoTable.finalY + 8;
    if (y + 40 > alto) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(10).text(`Total: ${lista.length}`, 14, y);

    // Hasta 3 firmas por fila, siempre centradas
    for (let i = 0; i < firmas.length; i += 3) {
      const fila = firmas.slice(i, i + 3);
      y += 28;
      if (y + 12 > alto) {
        doc.addPage();
        y = 35;
      }
      fila.forEach((nombre, j) => {
        const x = (ancho / (fila.length + 1)) * (j + 1);
        doc.line(x - 30, y, x + 30, y);
        doc.text(nombre, x, y + 5, { align: "center" });
        doc.text("Docente", x, y + 10, { align: "center" });
      });
      y += 10;
    }
    doc.save(`${tipo}s-${periodo}.pdf`);
  }

  const excel = () => {
    const nombre = esAsistencia
      ? `asistencia-${mesRep}`
      : `${tipo}s-${periodo}`;
    const titulos = [
      ...columnas,
      ...(esEstudiante ? ["Curso", "Paralelo"] : []),
    ];
    const filas = lista.map((u, i) => [
      ...fila(u, i),
      ...(esEstudiante ? [u.curso, u.paralelo] : []),
    ]);
    if (esAsistencia) filas.unshift(["", `Mes: ${nombreMes}`]);
    descargarExcel(nombre, titulos, filas);
  };

  const selector = (dato, texto, items) => (
    <select
      value={filtro[dato]}
      onChange={(e) => setFiltro({ ...filtro, [dato]: e.target.value })}
      className={campo}
    >
      <option value="">{texto}</option>
      {items.map(([valor, nombre]) => (
        <option key={valor} value={valor}>
          {nombre}
        </option>
      ))}
    </select>
  );

  return (
    <div className="w-full max-w-none! px-4 flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <select
          value={tipo}
          onChange={(e) => setTipo(e.target.value)}
          className={campo}
        >
          <option value="estudiante">Estudiantes</option>
          <option value="profesor">Docentes</option>
          <option value="asistencia">Asistencia</option>
        </select>
        {selector(
          "nivelId",
          "Todos los niveles",
          niveles.map((n) => [n.id, n.nombre]),
        )}
        {esEstudiante &&
          selector(
            "curso",
            "Todos los cursos",
            opciones("curso").map((c) => [c, c]),
          )}
        {esEstudiante &&
          selector(
            "paralelo",
            "Todos los paralelos",
            opciones("paralelo")
              .sort()
              .map((p) => [p, p]),
          )}
        <input
          value={periodo}
          onChange={(e) => setPeriodo(e.target.value)}
          aria-label="Periodo lectivo"
          className={campo}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {esAsistencia && (
          <input
            type="month"
            value={mesRep}
            onChange={(e) => e.target.value && setMesRep(e.target.value)}
            aria-label="Mes del reporte"
            className={`${campo} w-auto!`}
          />
        )}
        <button
          onClick={pdf}
          disabled={!lista.length}
          className={`${boton} disabled:opacity-50`}
        >
          <FileDown size={16} />
          Descargar PDF
        </button>
        <button
          onClick={excel}
          disabled={!lista.length}
          className={`${boton} disabled:opacity-50`}
        >
          <FileSpreadsheet size={16} />
          Descargar para Excel
        </button>
        <span className="text-sm opacity-70">{lista.length} registros</span>
      </div>

      <div className="overflow-auto max-h-[60vh] border border-[#C9A86C] rounded-xl">
        <table className="w-full text-sm text-left">
          <thead className="sticky top-0 bg-[#0F5A3A]">
            <tr>
              {[...columnas, ...(esEstudiante ? ["Curso"] : [])].map((c) => (
                <th key={c} className="p-2">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lista.map((u, i) => (
              <tr key={u.id}>
                {[...fila(u, i), ...(esEstudiante ? [grupoDe(u)] : [])].map(
                  (v, j) => (
                    <td key={j} className="p-2 border-b border-neutral-800">
                      {v}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
