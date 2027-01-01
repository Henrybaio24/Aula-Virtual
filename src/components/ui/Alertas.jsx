import Swal from "sweetalert2";

const estilo = {
  background: "#171717",
  color: "#F7E9CC",
  confirmButtonColor: "#0F5A3A",
  cancelButtonColor: "#404040",
  width: "24rem",
  backdrop: "rgba(0,0,0,0.75)",
};

const marco = {
  popup: "border! border-[#C9A86C]/40! rounded-3xl! shadow-2xl! p-6!",
  icon: "scale-75! my-2!",
  title: "text-xl! font-bold! p-0! mt-2!",
  htmlContainer: "text-sm! opacity-80! mt-2! mx-0!",
  actions: "w-full! gap-3! mt-5! *:flex-1 *:m-0!",
  confirmButton: "rounded-xl! py-2.5! text-sm! font-semibold!",
  cancelButton: "rounded-xl! py-2.5! text-sm! font-semibold!",
};

const marcoToast = { popup: "border! border-[#C9A86C]/60! rounded-2xl!" };

const svg = (trazo) =>
  `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${trazo}"/></svg>`;

const tipos = {
  guardar: { color: "#22C55E", icono: "M20 6 9 17l-5-5" },
  actualizar: {
    color: "#00B8FF",
    icono: "M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5",
  },
  eliminar: {
    color: "#f87171",
    icono: "M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14M10 11v5M14 11v5",
  },
  enviar: { color: "#00B8FF", icono: "M22 2 11 13M22 2l-7 20-4-9-9-4z" },
  calificar: {
    color: "#C9A86C",
    icono: "M12 2l3 6.3 7 1-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l7-1z",
  },
};

// Elige el tipo según lo que dice el mensaje
function tipoDe(texto) {
  if (/elimin/i.test(texto)) return tipos.eliminar;
  if (/actualiz|cambios|configuraci/i.test(texto)) return tipos.actualizar;
  if (/enviad|entregad/i.test(texto)) return tipos.enviar;
  if (/calific|nivel/i.test(texto)) return tipos.calificar;
  return tipos.guardar;
}

// Mensaje pequeño que desaparece solo
export const exito = (texto) => {
  const { color, icono } = tipoDe(texto);
  return Swal.fire({
    ...estilo,
    toast: true,
    backdrop: false,
    width: "22rem",
    position: "top-end",
    icon: "success",
    iconHtml: svg(icono),
    iconColor: color,
    title: texto,
    showConfirmButton: false,
    timer: 2500,
    timerProgressBar: true,
    customClass: marcoToast,
  });
};

// Aviso que el usuario debe cerrar
export const aviso = (texto, icono = "warning") =>
  icono === "exito"
    ? exito(texto)
    : Swal.fire({
        ...estilo,
        customClass: marco,
        icon: icono,
        iconColor: icono === "error" ? "#f87171" : "#C9A86C",
        title: icono === "error" ? "Algo salió mal" : "Atención",
        text: texto,
        confirmButtonText: "Entendido",
      });

// Pregunta de sí o no. Devuelve true si el usuario acepta
export async function confirmar(
  texto,
  { boton = "Sí, continuar", peligro = false } = {},
) {
  const r = await Swal.fire({
    ...estilo,
    customClass: marco,
    icon: peligro ? "warning" : "question",
    iconColor: peligro ? "#f87171" : "#00B8FF",
    ...(peligro && { iconHtml: svg(tipos.eliminar.icono) }),
    title: peligro ? "¿Eliminar?" : "¿Estás seguro?",
    text: texto,
    showCancelButton: true,
    confirmButtonText: peligro ? "Sí, eliminar" : boton,
    cancelButtonText: "Cancelar",
    ...(peligro && { confirmButtonColor: "#dc2626" }),
    reverseButtons: true,
    focusCancel: peligro,
  });
  return r.isConfirmed;
}
