import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import Layout from "./layouts/Layout";
import Login from "./pages/Login";
import Inscripcion from "./pages/Inscripcion";
import DiagnosticoPublico from "./pages/DiagnosticoPublico";

function Panel({ rol }) {
  const { usuario } = useAuth();
  if (!usuario) return <Navigate to="/" replace />;
  if (usuario.rol !== rol) return <Navigate to={`/${usuario.rol}`} replace />;
  return <Layout />;
}

function Rutas() {
  const { cargando } = useAuth();
  if (cargando)
    return (
      <main className="min-h-dvh flex items-center justify-center">
        Cargando...
      </main>
    );

  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/diagnostico" element={<DiagnosticoPublico />} />
      <Route path="/inscripcion" element={<Inscripcion />} />
      {["admin", "asistente", "profesor", "estudiante"].map((rol) => (
        <Route key={rol} path={`/${rol}`} element={<Panel rol={rol} />} />
      ))}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Rutas />
      </BrowserRouter>
    </AuthProvider>
  );
}
