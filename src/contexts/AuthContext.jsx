import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db, google } from "../config/firebase";

export const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      try {
        if (!user) return setUsuario(null);

        const snap = await getDoc(
          doc(db, "usuarios", user.email.toLowerCase()),
        );
        if (!snap.exists()) {
          setError("");
          setUsuario({
            rol: "inscripcion",
            correo: user.email.toLowerCase(),
            nombre: user.displayName ?? "",
          });
          return;
        }
        if (!snap.data().activo) {
          setError("Cuenta desactivada.");
          await signOut(auth);
          return;
        }
        setError("");
        setUsuario(snap.data());
      } catch (e) {
        setError(e.message);
      } finally {
        setCargando(false);
      }
    });
  }, []);

  const entrar = () =>
    signInWithPopup(auth, google).catch((e) => setError(e.message));
  const salir = () => {
    sessionStorage.clear();
    return signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ usuario, cargando, error, entrar, salir }}>
      {children}
    </AuthContext.Provider>
  );
}
