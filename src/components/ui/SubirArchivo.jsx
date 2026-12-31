import { useState } from "react";
import { Upload } from "lucide-react";
import { auth } from "../../config/firebase";
import { aviso } from "./Alertas";
import { estilos } from "./Boton";

const SERVIDOR =
  "https://script.google.com/macros/s/AKfycbyCVjcdRQWDAZyXYrEjaidJv6B8ZN0QBMGIeT3HFYf-EdkOm2BZBUIfZzqe9m7m5Rrjxg/exec";

const leer = (archivo) =>
  new Promise((listo, fallo) => {
    const lector = new FileReader();
    lector.onload = () => listo(lector.result.split(",")[1]);
    lector.onerror = fallo;
    lector.readAsDataURL(archivo);
  });

export default function SubirArchivo({
  carpeta,
  alSubir,
  texto = "Subir archivo",
}) {
  const [subiendo, setSubiendo] = useState(false);

  async function elegir(e) {
    const archivo = e.target.files[0];
    e.target.value = "";
    if (!archivo) return;
    if (archivo.size > 10 * 1024 * 1024)
      return aviso("El archivo supera los 10 MB", "error");

    setSubiendo(true);
    try {
      const respuesta = await fetch(SERVIDOR, {
        method: "POST",
        body: JSON.stringify({
          token: await auth.currentUser.getIdToken(),
          carpeta,
          nombre: archivo.name,
          tipo: archivo.type || "application/octet-stream",
          datos: await leer(archivo),
        }),
      });
      const r = await respuesta.json();
      if (!r.ok) throw new Error(r.error);
      await alSubir(r.url);
    } catch (error) {
      aviso("No se pudo subir: " + error.message, "error");
    } finally {
      setSubiendo(false);
    }
  }

  return (
    <label
      className={`${estilos({ color: "azul" })} justify-center cursor-pointer ${subiendo ? "opacity-60 pointer-events-none" : ""}`}
    >
      <Upload size={16} />
      {subiendo ? "Subiendo..." : texto}
      <input type="file" hidden onChange={elegir} disabled={subiendo} />
    </label>
  );
}
