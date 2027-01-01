import { estilos } from "../components/ui/Boton";
import { LogOut, LogIn } from "lucide-react";
import { useState } from "react";
import { Navigate } from "react-router-dom";
import { doc, getDoc, serverTimestamp, writeBatch } from "firebase/firestore";
import { db } from "../config/firebase";
import { useAuth } from "../contexts/AuthContext";
import { boton, campo, datosDe } from "../components/ui/Comunes";
import { esquemaCodigo, validarConZod } from "../utils/validaciones";

export default function Inscripcion() {
  const { usuario, salir } = useAuth();
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  if (usuario?.rol !== "inscripcion") return <Navigate to="/" replace />;

  async function ingresar(e) {
    e.preventDefault();
    setError("");
    const res = validarConZod(esquemaCodigo, datosDe(e).codigo ?? "");
    if (!res.ok) return setError(res.error);
    const codigo = res.datos;
    setEnviando(true);
    try {
      const ref = doc(db, "codigos", codigo);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        setError("El código no es válido o ya fue usado");
        return setEnviando(false);
      }
      const { nombre, curso, paralelo, nivelId } = snap.data();
      const lote = writeBatch(db);
      lote.set(doc(db, "usuarios", usuario.correo), {
        nombre,
        correo: usuario.correo,
        rol: "estudiante",
        nivelId,
        curso,
        paralelo,
        activo: true,
        fechaRegistro: serverTimestamp(),
        codigo,
      });
      lote.delete(ref);
      await lote.commit();
      window.location.reload();
    } catch (e) {
      setError("No se pudo ingresar: " + e.message);
      setEnviando(false);
    }
  }

  return (
    <main className="min-h-dvh flex items-center justify-center p-4">
      <form
        onSubmit={ingresar}
        noValidate
        className="w-full max-w-md rounded-3xl border border-[#C9A86C]/60 bg-neutral-900 p-8 flex flex-col gap-4 text-center"
      >
        <h1 className="text-2xl font-bold">Ingresa tu código</h1>
        <p className="text-sm opacity-70 break-words">{usuario.correo}</p>
        <input
          name="codigo"
          required
          maxLength={12}
          autoFocus
          placeholder="Código personal"
          className={`${campo} uppercase text-center text-xl`}
        />
        <button disabled={enviando} className={`${boton} disabled:opacity-50`}>
          <LogIn size={16} />
          {enviando ? "Ingresando..." : "Ingresar"}
        </button>
        {error && (
          <p role="alert" className="text-red-400 text-sm">
            {error}
          </p>
        )}
        <button
          type="button"
          onClick={salir}
          className={estilos({ color: "caqui", tamano: "chico" })}
        >
          <LogOut size={14} />
          Salir
        </button>
      </form>
    </main>
  );
}
