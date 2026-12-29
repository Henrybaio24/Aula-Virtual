import { useState } from "react";
import { Navigate } from "react-router-dom";
import { Code2, LogIn } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

function Logo() {
  const [falta, setFalta] = useState(false);
  // El logo va en la carpeta public, con el nombre logo.png
  return (
    <div className="size-40 rounded-full bg-[#F7E9CC] border-4 border-[#C9A86C] shadow-xl shadow-black/50 flex items-center justify-center overflow-hidden">
      {falta ? (
        <Code2 size={64} className="text-[#0F5A3A]" />
      ) : (
        <img
          src="/logo.jpg"
          alt="Logo del Club de Programación"
          onError={() => setFalta(true)}
          className="size-full object-contain p-2"
        />
      )}
    </div>
  );
}

const mensaje = (error) => {
  if (error.includes("popup-closed") || error.includes("cancelled-popup"))
    return "Cerraste la ventana de Google. Inténtalo de nuevo.";
  if (error.includes("popup-blocked"))
    return "El navegador bloqueó la ventana. Permite las ventanas emergentes.";
  if (error.includes("network")) return "No hay conexión a internet.";
  return error;
};

export default function Login() {
  const { usuario, entrar, error } = useAuth();
  if (usuario) return <Navigate to={`/${usuario.rol}`} replace />;

  return (
    <main className="min-h-dvh flex items-center justify-center p-4 bg-[radial-gradient(circle_at_top,#0F5A3A,#121212_65%)]">
      <section className="w-full max-w-md rounded-3xl bg-[#121212]/90 border border-[#C9A86C]/60 shadow-2xl shadow-black/60 p-8 flex flex-col items-center gap-5 text-center">
        <Logo />
        <div>
          <p className="text-sm text-[#C9A86C]">
            Unidad Educativa Fiscal Benito Juárez
          </p>
          <h1 className="text-3xl font-bold mt-1">Club de Programación</h1>
          <p className="mt-2 text-[#22C55E] tracking-wide">
            Aprender • Crear • Innovar
          </p>
        </div>

        <button
          onClick={entrar}
          className="w-full flex items-center justify-center gap-3 rounded-full bg-[#F7E9CC] text-[#121212] font-semibold py-3 cursor-pointer transition hover:bg-white hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#00B8FF]"
        >
          <LogIn size={20} /> Iniciar sesión con Google
        </button>

        {error && (
          <p
            role="alert"
            className="w-full rounded-xl border border-red-500 bg-red-500/10 p-3 text-sm"
          >
            {mensaje(error)}
          </p>
        )}
        <p className="text-xs opacity-60">
          ¿Ya tienes tu código? Inicia sesión con Google e ingrésalo.
        </p>
      </section>
    </main>
  );
}
