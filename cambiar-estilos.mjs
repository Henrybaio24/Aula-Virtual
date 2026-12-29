// Uso:  node cambiar-estilos.mjs            (solo muestra qué cambiaría)
//       node cambiar-estilos.mjs --aplicar  (guarda los cambios)
import fs from "node:fs";
import path from "node:path";

// EDITA AQUÍ: "clase actual": "clase nueva"
const CAMBIOS = {
  "rounded-full": "rounded-md",
  "px-3": "px-4",
  "py-1.5": "py-2",
  "text-xs": "text-sm",
};

const CARPETA = "src";
// En estos archivos se revisan todos los textos, no solo las etiquetas <button>
const CENTRALES = ["Accion.jsx", "estilosBotones.js"];
const aplicar = process.argv.includes("--aplicar");

const cambiar = (clases) =>
  clases.split(/(\s+)/).map((c) => (Object.hasOwn(CAMBIOS, c) ? CAMBIOS[c] : c)).join("");

// Posición donde termina la etiqueta (ignora los ">" dentro de {...} y comillas)
function finEtiqueta(texto, i) {
  let llaves = 0;
  let comilla = null;
  for (; i < texto.length; i++) {
    const c = texto[i];
    if (comilla) {
      if (c === comilla) comilla = null;
    } else if (c === '"' || c === "'" || c === "`") comilla = c;
    else if (c === "{") llaves++;
    else if (c === "}") llaves--;
    else if (c === ">" && llaves === 0) return i + 1;
  }
  return texto.length;
}

function procesar(archivo) {
  const original = fs.readFileSync(archivo, "utf8");
  let nuevo = "";

  if (CENTRALES.includes(path.basename(archivo))) {
    nuevo = original.replace(/(["'`])((?:(?!\1)[^\n])*)\1/g, (_, q, s) => q + cambiar(s) + q);
  } else {
    let ultimo = 0;
    for (const m of original.matchAll(/<button\b/g)) {
      const fin = finEtiqueta(original, m.index);
      const etiqueta = original.slice(m.index, fin);
      const editada = etiqueta.replace(/className="([^"]*)"/, (_, s) => `className="${cambiar(s)}"`);
      if (/className=\{/.test(etiqueta)) {
        const linea = original.slice(0, m.index).split("\n").length;
        console.log(`  Revisar a mano (className dinámico): ${archivo}:${linea}`);
      }
      nuevo += original.slice(ultimo, m.index) + editada;
      ultimo = fin;
    }
    nuevo += original.slice(ultimo);
  }

  if (nuevo === original) return 0;
  if (aplicar) fs.writeFileSync(archivo, nuevo);
  console.log(`${aplicar ? "Cambiado" : "Cambiaría"}: ${archivo}`);
  return 1;
}

function recorrer(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).reduce((total, e) => {
    const ruta = path.join(dir, e.name);
    if (e.isDirectory()) return total + (e.name === "node_modules" ? 0 : recorrer(ruta));
    const sirve = /\.(jsx|tsx)$/.test(e.name) || CENTRALES.includes(e.name);
    return total + (sirve ? procesar(ruta) : 0);
  }, 0);
}

if (!fs.existsSync(CARPETA)) {
  console.error(`No encuentro la carpeta "${CARPETA}". Ejecuta esto en la raíz del proyecto.`);
  process.exit(1);
}
console.log(`Archivos afectados: ${recorrer(CARPETA)}`);