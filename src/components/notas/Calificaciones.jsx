import { FileSpreadsheet, FileDown } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { campo, useColeccion } from "../ui/Comunes";
import Buscador from "../ui/Buscador";
import PantallaCompleta from "../ui/PantallaCompleta";
import Accion from "../ui/Accion";

import { useEscala } from "./escala";

import { descargarPDF, descargarExcel } from "./reportes";
import { usePeriodo, boton, celdaBase as celda } from "../ui/Comunes";
import { formatearFecha } from "../../utils/fechas";
import { faltas } from "./faltas";

function useNotas(filtro, valor, estudiantes) {
  const { usuario } = useAuth();
  const tareas = useColeccion("tareas", "nivelId", usuario.nivelId);
  const pruebas = useColeccion("pruebas", "nivelId", usuario.nivelId);
  const entregas = useColeccion("entregasTareas", filtro, valor);
  const resultados = useColeccion("resultadosPruebas", filtro, valor);
  const clases = useColeccion("clases", "nivelId", usuario.nivelId);
  const inicio = usePeriodo()?.inicio;

  const aFecha = (f) => f?.toDate?.() ?? null;

  const armar = (lista, actividades, idActividad, tipo) =>
    lista.flatMap((x) => {
      const a = actividades.find((act) => act.id === x[idActividad]);
      if (!a || typeof x.nota !== "number") return [];
      const f = aFecha(a.creada ?? a.abre ?? a.fechaLimite);
      if (inicio && f && f < new Date(`${inicio}T00:00`)) return [];
      return [
        {
          id: x.id,
          actividad: a.id,
          estudiante: x.estudianteId,
          titulo: a.titulo,
          clase: clases.find((c) => c.id === a.claseId)?.titulo ?? "—",
          fecha: aFecha(a.creada ?? a.abre ?? a.fechaLimite),
          tipo,
          categoria: a.categoria ?? "Formativa",
          nota: x.nota,
          modalidad:
            a.modalidad ??
            (a.grupal === true
              ? "Grupal"
              : a.grupal === false
                ? "Individual"
                : "—"),
          limite: aFecha(a.fechaLimite ?? a.cierra),
          entregado:
            tipo === "Prueba"
              ? x.inicio
                ? new Date(x.inicio)
                : null
              : aFecha(x.fechaEntrega),
          observacion: x.comentarioProfesor || x.comentario || "—",
        },
      ];
    });

  const f = faltas({ tareas, pruebas, entregas, resultados, estudiantes });

  return [
    ...armar([...entregas, ...f.tareas], tareas, "tareaId", "Tarea"),
    ...armar([...resultados, ...f.pruebas], pruebas, "pruebaId", "Prueba"),
  ].sort((a, b) => (b.fecha ?? 0) - (a.fecha ?? 0));
}

function Tabla({ columnas, children, alto = "max-h-[60vh]" }) {
  return (
    <div className={`overflow-auto ${alto} border border-[#C9A86C] rounded-xl`}>
      <table className="w-full text-sm text-left">
        <thead className="sticky top-0 bg-[#0F5A3A]">
          <tr>
            {columnas.map((c) => (
              <th key={c} className="p-2 whitespace-nowrap">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function Detalle({ notas, alto }) {
  const { convertir } = useEscala();
  const ver = (f) => formatearFecha(f) || "—";
  if (!notas.length) return <p className="opacity-70">Todavía no hay notas.</p>;
  return (
    <Tabla
      alto={alto}
      columnas={[
        "Fecha",
        "Clase",
        "Actividad",
        "Tipo",
        "Modalidad",
        "Categoría",
        "Fecha límite",
        "Entregado",
        "Observación",
        "Nota",
      ]}
    >
      {notas.map((n) => (
        <tr key={n.id}>
          <td className={celda}>{ver(n.fecha)}</td>
          <td className={celda}>{n.clase}</td>
          <td className={celda}>{n.titulo}</td>
          <td className={celda}>{n.tipo}</td>
          <td className={celda}>{n.modalidad}</td>
          <td className={celda}>{n.categoria}</td>
          <td className={celda}>{ver(n.limite)}</td>
          <td className={celda}>{ver(n.entregado)}</td>
          <td className={celda}>{n.observacion}</td>
          <td className={`${celda} font-bold`}>{convertir(n.nota)}</td>
        </tr>
      ))}
    </Tabla>
  );
}

function NotasEstudiante() {
  const { escala, convertir, promediar: promedio } = useEscala();
  const { usuario } = useAuth();
  const notas = useNotas("estudianteId", usuario.correo, [usuario]);

  return (
    <div className="w-full max-w-none! px-4 flex flex-col gap-4">
      <div className="rounded-2xl p-4 flex justify-between items-center bg-[#0F5A3A] border border-[#C9A86C]">
        <p className="text-xl">Mi promedio</p>
        <p className="text-4xl font-bold">
          {convertir(promedio(notas))} / {escala}
        </p>
      </div>
      <Detalle notas={notas} alto="max-h-[70vh]" />
    </div>
  );
}

function NotasDocente() {
  const { escala, convertir, promediar: promedio } = useEscala();
  const { usuario } = useAuth();
  const usuarios = useColeccion("usuarios", "nivelId", usuario.nivelId);
  const estudiantes = usuarios.filter((u) => u.rol === "estudiante");
  const notas = useNotas("nivelId", usuario.nivelId, estudiantes);
  const [buscar, setBuscar] = useState("");
  const [curso, setCurso] = useState("");
  const [paralelo, setParalelo] = useState("");
  const [elegido, setElegido] = useState(null);

  const opciones = (campoDato) =>
    [...new Set(estudiantes.map((u) => u[campoDato]).filter(Boolean))].sort();
  const filas = estudiantes
    .filter((u) => !curso || u.curso === curso)
    .filter((u) => !paralelo || u.paralelo === paralelo)
    .filter((u) => u.nombre.toLowerCase().includes(buscar.toLowerCase()))
    .sort((a, b) => a.nombre.localeCompare(b.nombre));
  const de = (u) => notas.filter((n) => n.estudiante === u.correo);

  const niveles = useColeccion("niveles", "__name__", usuario.nivelId);
  const nivel = niveles[0]?.nombre ?? "";
  const cursoDe = (u) => `${u.curso ?? ""} ${u.paralelo ?? ""}`.trim();

  const pdf = () => {
    // Lista de actividades sin repetir, de la más antigua a la más nueva
    const actividades = [
      ...new Map(filas.flatMap(de).map((n) => [n.actividad, n])).values(),
    ].sort((a, b) => (a.fecha ?? 0) - (b.fecha ?? 0));

    descargarPDF({
      nivel,
      escala,
      curso: [curso, paralelo].filter(Boolean).join(" "),
      profesores: usuarios
        .filter((u) => u.rol === "profesor" && u.activo)
        .map((u) => u.nombre),
      actividades: actividades.map((a) => ({
        clase: a.clase,
        titulo: a.titulo,
        tipo: `${a.tipo} ${a.categoria}`,
        fecha: formatearFecha(a.fecha) || "—",
      })),
      estudiantes: filas.map((u) => ({
        nombre: u.nombre,
        curso: cursoDe(u),
        notas: actividades.map((a) => {
          const n = de(u).find((x) => x.actividad === a.actividad);
          return n ? convertir(n.nota) : "—";
        }),
        promedio: convertir(promedio(de(u))),
      })),
    });
  };

  const excel = () =>
    descargarExcel(
      `notas-${nivel}`,
      [
        "Estudiante",
        "Curso",
        "Especialidad",
        "Fecha",
        "Clase",
        "Actividad",
        "Tipo",
        `Nota (sobre ${escala})`,
      ],
      filas.flatMap((u) =>
        de(u).map((n) => [
          u.nombre,
          cursoDe(u),
          u.especialidad,
          formatearFecha(n.fecha),
          n.clase,
          n.titulo,
          n.tipo,
          convertir(n.nota),
        ]),
      ),
    );

  return (
    <div className="w-full max-w-none! px-4 flex flex-col gap-3">
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <Buscador
          valor={buscar}
          alCambiar={setBuscar}
          texto="Buscar estudiante..."
        />
        <select
          value={curso}
          onChange={(e) => setCurso(e.target.value)}
          className={`${campo} lg:max-w-52`}
        >
          <option value="">Todos los cursos</option>
          {opciones("curso").map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select
          value={paralelo}
          onChange={(e) => setParalelo(e.target.value)}
          className={`${campo} lg:max-w-52`}
        >
          <option value="">Todos los paralelos</option>
          {opciones("paralelo").map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>

        <div className="flex gap-3 lg:ml-auto shrink-0">
          <button
            onClick={pdf}
            className={`${boton} w-auto! whitespace-nowrap`}
          >
            <FileDown size={16} />
            Descargar PDF
          </button>
          <button
            onClick={excel}
            className={`${boton} w-auto! whitespace-nowrap`}
          >
            <FileSpreadsheet size={16} />
            Descargar para Excel
          </button>
        </div>
      </div>

      <Tabla
        columnas={["Estudiante", "Curso", "Calificadas", "Promedio", "Detalle"]}
      >
        {filas.map((u) => (
          <tr key={u.id}>
            <td className={celda}>{u.nombre}</td>
            <td className={celda}>
              {u.curso} {u.paralelo}
            </td>
            <td className={celda}>{de(u).length}</td>
            <td className={`${celda} font-bold`}>
              {convertir(promedio(de(u)))}
            </td>
            <td className={celda}>
              <Accion tipo="ver" onClick={() => setElegido(u)}>
                Ver
              </Accion>
            </td>
          </tr>
        ))}
      </Tabla>

      {elegido && (
        <PantallaCompleta
          ancho="max-w-5xl"
          volver="Volver a las notas"
          alVolver={() => setElegido(null)}
        >
          <div className="rounded-2xl p-6 bg-[#0F5A3A] border border-[#C9A86C] flex justify-between items-center gap-4">
            <div>
              <h2 className="text-2xl font-bold">{elegido.nombre}</h2>
              <p>
                {elegido.curso} {elegido.paralelo} · {de(elegido).length}{" "}
                actividades calificadas
              </p>
            </div>
            <p className="text-4xl font-bold">
              {convertir(promedio(de(elegido)))}
              <span className="text-base"> / {escala}</span>
            </p>
          </div>
          <Detalle notas={de(elegido)} />
        </PantallaCompleta>
      )}
    </div>
  );
}

export default function Calificaciones() {
  const { usuario } = useAuth();
  return usuario.rol === "profesor" ? <NotasDocente /> : <NotasEstudiante />;
}
