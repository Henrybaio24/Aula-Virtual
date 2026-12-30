import { Save } from "lucide-react";
import { useEffect, useState } from "react";
import { useEscala } from "../notas/escala";
import { boton, campo } from "../ui/Comunes";
import { aviso, exito } from "../ui/Alertas";

export default function Configuracion() {
  const { config, guardar } = useEscala();
  const [form, setForm] = useState(config);
  useEffect(() => setForm(config), [config]);

  const cambiar = (dato, valor) => setForm({ ...form, [dato]: valor });

  async function enviar(e) {
    e.preventDefault();
    const nueva = {
      escala: Number(form.escala),
      decimales: Number(form.decimales),
      minima: Number(form.minima),
      pesoFormativas: Number(form.pesoFormativas),
    };
    if (nueva.minima > nueva.escala)
      return aviso(
        "La nota para aprobar no puede ser mayor que la nota máxima",
      );
    try {
      await guardar(nueva);
      exito("Configuración guardada");
    } catch (error) {
      aviso("No se pudo guardar: " + error.message, "error");
    }
  }

  const numero = (dato, texto, min, max) => (
    <label className="flex flex-col gap-1">
      {texto}
      <input
        type="number"
        min={min}
        max={max}
        step="any"
        required
        value={form[dato]}
        onChange={(e) => cambiar(dato, e.target.value)}
        className={campo}
      />
    </label>
  );

  return (
    <form onSubmit={enviar} className="w-full px-4 flex flex-col gap-4">
      <section className="border border-[#C9A86C] rounded-2xl p-5 flex flex-col gap-3">
        <h2 className="text-xl font-bold">Calificación</h2>
        {numero("escala", "Nota máxima (ej: 10, 20, 50, 100)", 1, 1000)}
        {numero("minima", "Nota mínima para aprobar", 0, 1000)}
        <label className="flex flex-col gap-1">
          Decimales
          <select
            value={form.decimales}
            onChange={(e) => cambiar("decimales", e.target.value)}
            className={campo}
          >
            <option value="0">Sin decimales (8)</option>
            <option value="1">Un decimal (8,5)</option>
            <option value="2">Dos decimales (8,75)</option>
          </select>
        </label>
      </section>

      <section className="border border-[#C9A86C] rounded-2xl p-5 flex flex-col gap-3">
        <h2 className="text-xl font-bold">Promedio</h2>
        {numero(
          "pesoFormativas",
          "Porcentaje de las actividades formativas",
          0,
          100,
        )}
        <p className="text-sm opacity-70">
          Las sumativas valen el {100 - Number(form.pesoFormativas)} %.
        </p>
      </section>

      <button className={boton}><Save size={16} /> Guardar configuración</button>
    </form>
  );
}
