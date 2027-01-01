export function formatearFecha(valor, opciones) {
    if (!valor) return "";
    const fecha = valor.toDate ? valor.toDate() : new Date(valor);
    if (Number.isNaN(fecha.getTime())) return "";
    return fecha.toLocaleDateString("es-EC", opciones);
}