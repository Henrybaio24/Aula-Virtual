import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import {
  BookOpen,
  Code2,
  House,
  Inbox,
  LogOut,
  Megaphone,
  Menu,
  Settings,
  Users,
  X,
  ShieldCheck,
  Presentation,
  GraduationCap,
  UserCog,
  ClipboardCheck,
  CalendarCheck,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { auth, db } from "../config/firebase";
import AdminPanel from "../pages/AdminPanel";
import Publicaciones from "../components/clases/Publicaciones";
import Clases from "../components/clases/Clases";
import Notificaciones from "../components/inicio/Notificaciones";
import Inicio from "../components/inicio/Inicio";
import Estudiantes from "../components/usuarios/Estudiantes";
import Entregas from "../components/tareas/Entregas";
import Calificaciones from "../components/notas/Calificaciones";
import VerNivel from "../components/admin/VerNivel";
import Carnet from "../components/carnet/Carnet";
import Configuracion from "../components/configuracion/Configuracion";
import Grupos from "../components/grupos/Grupos";
import Reportes from "../components/admin/Reportes";
import PanelDiagnostico from "../components/admin/PanelDiagnostico";
import Asistencia from "../components/asistencia/Asistencia";
import Periodos from "../components/admin/Periodos";
import Bienvenida from "../components/inicio/Bienvenida";
import usePendientes from "../components/inicio/usePendientes";
import CampanaDocente from "../components/inicio/CampanaDocente";

function Logo() {
  const [falta, setFalta] = useState(false);
  return (
    <span className="size-11 shrink-0 rounded-full bg-[#F7E9CC] border-2 border-[#C9A86C] flex items-center justify-center overflow-hidden">
      {falta ? (
        <Code2 className="text-[#0F5A3A]" />
      ) : (
        <img
          src="/logo.jpg"
          alt=""
          onError={() => setFalta(true)}
          className="size-full object-contain p-0.5"
        />
      )}
    </span>
  );
}

function Avatar({ nombre }) {
  const [falta, setFalta] = useState(false);
  const foto = auth.currentUser?.photoURL;
  return (
    <span className="size-10 shrink-0 rounded-full bg-[#0F5A3A] border border-[#22C55E] flex items-center justify-center font-bold overflow-hidden">
      {foto && !falta ? (
        <img
          src={foto}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFalta(true)}
          className="size-full object-cover"
        />
      ) : (
        nombre.charAt(0).toUpperCase()
      )}
    </span>
  );
}

const roles = {
  admin: { texto: "Admin", Icono: ShieldCheck },
  profesor: { texto: "Profesor", Icono: Presentation },
  estudiante: { texto: "Estudiante", Icono: GraduationCap },
  asistente: { texto: "Asistente", Icono: UserCog },
};

export default function Layout() {
  const { usuario, salir } = useAuth();
  const { texto: nombreRol, Icono: IconoRol } = roles[usuario.rol];
  const [nivel, setNivel] = useState("");
  const conNivel = ["profesor", "estudiante"].includes(usuario.rol);

  const [diagOculto, setDiagOculto] = useState(false);
  const pendientes = usePendientes(usuario, diagOculto);

  useEffect(() => {
    if (usuario.rol !== "profesor") return;
    return onSnapshot(doc(db, "diagnostico", "config"), (s) =>
      setDiagOculto(s.data()?.oculto ?? false),
    );
  }, [usuario.rol]);

  useEffect(() => {
    if (!conNivel || !usuario.nivelId) return;
    return onSnapshot(doc(db, "niveles", usuario.nivelId), (s) =>
      setNivel(s.data()?.nombre ?? ""),
    );
  }, [conNivel, usuario.nivelId]);
  const memoria = `vista-${usuario.correo}`;
  const [actual, setActual] = useState(
    () =>
      sessionStorage.getItem(memoria) ??
      (["admin", "asistente"].includes(usuario.rol) ? "Gestión" : "Inicio"),
  );

  useEffect(() => {
    sessionStorage.setItem(memoria, actual);
  }, [memoria, actual]);
  const [abierto, setAbierto] = useState(window.innerWidth >= 768);
  const [visitadas, setVisitadas] = useState([actual]);
  if (!visitadas.includes(actual)) setVisitadas([...visitadas, actual]);

  const gestion = { nombre: "Gestión", Icono: Settings, vista: <AdminPanel /> };
  const avisos = {
    nombre: "Avisos",
    Icono: Megaphone,
    vista: <Publicaciones tipo="avisos" />,
  };

  const diagnostico = {
    nombre: "Diagnóstico",
    Icono: ClipboardCheck,
    vista: <PanelDiagnostico />,
  };
  const secciones =
    usuario.rol === "admin"
      ? [
          gestion,
          diagnostico,
          { nombre: "Niveles", Icono: BookOpen, vista: <VerNivel /> },
          { nombre: "Reportes", Icono: Inbox, vista: <Reportes /> },
          { nombre: "Periodos", Icono: CalendarCheck, vista: <Periodos /> },
          avisos,
        ]
      : usuario.rol === "asistente"
        ? [gestion]
        : [
            {
              nombre: "Inicio",
              Icono: House,
              vista: <Inicio irA={setActual} />,
            },
            { nombre: "Clases", Icono: BookOpen, vista: <Clases /> },
            ...(["profesor", "estudiante"].includes(usuario.rol)
              ? [
                  {
                    nombre: "Notas",
                    Icono: GraduationCap,
                    vista: <Calificaciones />,
                  },
                ]
              : []),
            ...(usuario.rol === "estudiante"
              ? [{ nombre: "Mi carnet", Icono: Code2, vista: <Carnet /> }]
              : []),
            ...(usuario.rol === "profesor"
              ? [
                  {
                    nombre: "Estudiantes",
                    Icono: Users,
                    vista: <Estudiantes />,
                  },
                  ...(diagOculto ? [] : [diagnostico]),
                  {
                    nombre: "Asistencia",
                    Icono: CalendarCheck,
                    vista: <Asistencia />,
                  },
                  { nombre: "Grupos", Icono: UserCog, vista: <Grupos /> },
                  { nombre: "Entregas", Icono: Inbox, vista: <Entregas /> },
                  {
                    nombre: "Configuración",
                    Icono: Settings,
                    vista: <Configuracion />,
                  },
                ]
              : []),
            ...(usuario.gestor ? [gestion] : []),
          ];

  function ir(nombre) {
    setActual(nombre);
    if (window.innerWidth < 768) setAbierto(false);
  }

  return (
    <div className="h-dvh flex">
      <Bienvenida />
      {abierto && (
        <div
          onClick={() => setAbierto(false)}
          className="md:hidden fixed inset-0 z-20 bg-black/60"
        />
      )}

      {abierto && (
        <aside className="fixed md:static inset-y-0 left-0 z-30 w-64 shrink-0 flex flex-col bg-[#0c1a14] border-r border-[#C9A86C]/30">
          <div className="flex items-center gap-3 p-4 border-b border-white/10">
            <Logo />
            <div className="flex-1 leading-tight">
              <p className="font-bold">Club de Programación</p>
              <p className="text-xs text-[#C9A86C]">U.E.F. Benito Juárez</p>
            </div>
            <button
              onClick={() => setAbierto(false)}
              aria-label="Cerrar menú"
              className="md:hidden cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto p-3 flex flex-col gap-1">
            {secciones.map(({ nombre, Icono }) => (
              <button
                key={nombre}
                onClick={() => ir(nombre)}
                aria-current={actual === nombre ? "page" : undefined}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-left font-medium cursor-pointer transition ${actual === nombre ? "bg-[#0F5A3A] text-white shadow-lg" : "hover:bg-white/10"}`}
              >
                <Icono size={20} /> {nombre}
                {pendientes[nombre] > 0 && (
                  <span className="ml-auto min-w-6 px-1.5 rounded-full bg-red-600 text-white text-xs font-bold text-center leading-6">
                    {pendientes[nombre]}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="m-3 p-3 rounded-2xl bg-white/5 flex items-center gap-3">
            <Avatar nombre={usuario.nombre} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold truncate">{usuario.nombre}</p>
              <p className="text-xs capitalize text-[#22C55E]">{usuario.rol}</p>
            </div>
            <button
              onClick={salir}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className="p-2 rounded-lg cursor-pointer hover:bg-red-500/20 hover:text-red-400"
            >
              <LogOut size={18} />
            </button>
          </div>
        </aside>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="flex items-center gap-4 px-4 py-3 border-b border-white/10">
          <button
            onClick={() => setAbierto(!abierto)}
            aria-label="Menú"
            className="relative p-2 rounded-lg cursor-pointer hover:bg-white/10"
          >
            <Menu />
            {Object.values(pendientes).some((n) => n > 0) && (
              <span className="absolute top-1 right-1 size-2.5 rounded-full bg-red-600" />
            )}
          </button>
          <h1 className="flex-1 text-xl font-bold">{actual}</h1>
          {usuario.rol === "estudiante" && <Notificaciones irA={setActual} />}
          {usuario.rol === "profesor" && <CampanaDocente irA={setActual} />}
          <span className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#0F5A3A] border border-[#22C55E]/60 text-sm font-semibold">
            <IconoRol size={18} className="text-[#22C55E]" /> {nombreRol}
            {nivel && (
              <span className="border-l border-white/30 pl-2 text-[#F7E9CC]">
                {nivel}
              </span>
            )}
          </span>
        </header>

        <main className="flex-1 overflow-y-auto py-6">
          {secciones
            .filter((s) => visitadas.includes(s.nombre))
            .map((s) => (
              <div key={s.nombre} hidden={actual !== s.nombre}>
                <div className="flex flex-col items-center [&>*]:max-w-3xl">
                  {s.vista}
                </div>
              </div>
            ))}
        </main>
      </div>
    </div>
  );
}
