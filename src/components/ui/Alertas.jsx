import Swal from "sweetalert2";

const estilo = {
  background: "#171717",
  color: "#F7E9CC",
  confirmButtonColor: "#0F5A3A",
  cancelButtonColor: "#404040",
};

// Aviso que el usuario debe cerrar
export const aviso = (texto, icono = "warning") =>
  Swal.fire({
    ...estilo,
    icon: icono,
    title: icono === "error" ? "Algo salió mal" : "Atención",
    text: texto,
    confirmButtonText: "Entendido",
  });

// Mensaje pequeño que desaparece solo
export const exito = (texto) =>
  Swal.fire({
    ...estilo,
    toast: true,
    position: "top-end",
    icon: "success",
    title: texto,
    showConfirmButton: false,
    timer: 2500,
    timerProgressBar: true,
  });

// Pregunta de sí o no. Devuelve true si el usuario acepta
export async function confirmar(
  texto,
  { boton = "Sí, continuar", peligro = false } = {},
) {
  const r = await Swal.fire({
    ...estilo,
    icon: peligro ? "warning" : "question",
    title: "¿Estás seguro?",
    text: texto,
    showCancelButton: true,
    confirmButtonText: boton,
    cancelButtonText: "Cancelar",
    ...(peligro && { confirmButtonColor: "#dc2626" }),
    reverseButtons: true,
    focusCancel: peligro,
  });
  return r.isConfirmed;
}
