import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatearFecha } from "../../utils/fechas";

// Convierte el logo de la carpeta public para poder ponerlo en el PDF
export const cargarLogo = () => new Promise((listo) => {
    const img = new Image();
    img.onload = () => {
        const c = document.createElement("canvas");
        c.width = c.height = 300;
        c.getContext("2d").drawImage(img, 0, 0, 300, 300);
        listo(c.toDataURL("image/png"));
    };
    img.onerror = () => listo(null); // sin logo, el PDF se genera igual
    img.src = "/logo.jpg";
});

export async function descargarPDF({ nivel, curso, profesores, escala, actividades, estudiantes }) {
    const pdf = new jsPDF({ orientation: "landscape" });
    const logo = await cargarLogo();
    const ancho = pdf.internal.pageSize.getWidth();
    const alto = pdf.internal.pageSize.getHeight();
    const cuadricula = {
        theme: "grid",
        margin: { left: 10, right: 10 },
        styles: { fontSize: 8, lineColor: [120, 120, 120], lineWidth: 0.2, textColor: 20, valign: "middle" },
        headStyles: { fillColor: [15, 90, 58], textColor: 255, halign: "center" },
    };

    // Encabezado
    pdf.setDrawColor(120).rect(10, 8, ancho - 20, 26);
    if (logo) pdf.addImage(logo, "PNG", 13, 10, 22, 22);
    pdf.setFont("helvetica", "bold").setFontSize(13)
        .text("UNIDAD EDUCATIVA FISCAL BENITO JUÁREZ", ancho / 2, 16, { align: "center" });
    pdf.setFontSize(11).text("CLUB DE PROGRAMACIÓN — CUADRO DE CALIFICACIONES", ancho / 2, 23, { align: "center" });
    pdf.setFont("helvetica", "normal").setFontSize(9).text(
        `Nivel: ${nivel}     ${curso ? `Grupo: ${curso}     ` : ""}Calificación sobre ${escala}     Fecha: ${formatearFecha(new Date())}`,
        ancho / 2, 30, { align: "center" });

    const muchas = actividades.length > 12; // letra y columnas más compactas

    // Cuadro principal: estudiantes en filas, actividades en columnas
    autoTable(pdf, {
        ...cuadricula,
        startY: 38,
        head: [["N.º", "Estudiante", "Curso", ...actividades.map((_, i) => `A${i + 1}`), "Promedio"]],
        body: estudiantes.map((e, i) => [i + 1, e.nombre, e.curso, ...e.notas, e.promedio]),
        styles: { ...cuadricula.styles, halign: "center", ...(muchas && { fontSize: 7, cellPadding: 1.2 }) },
        alternateRowStyles: { fillColor: [242, 246, 244] },
        columnStyles: {
            0: { cellWidth: 10 },
            1: { cellWidth: muchas ? 48 : 60, halign: "left" },
            2: { cellWidth: muchas ? 18 : 26 },
            [actividades.length + 3]: { cellWidth: muchas ? 15 : 20, fontStyle: "bold", fillColor: [247, 233, 204] },
        },
        horizontalPageBreak: actividades.length > 24,
        horizontalPageBreakRepeat: [0, 1],
    });

    // Qué significa cada columna
    autoTable(pdf, {
        ...cuadricula,
        startY: pdf.lastAutoTable.finalY + 6,
        head: [["Código", "Clase", "Actividad", "Tipo", "Fecha"]],
        body: actividades.map((a, i) => [`A${i + 1}`, a.clase, a.titulo, a.tipo, a.fecha]),
        columnStyles: { 0: { cellWidth: 16, halign: "center" }, 3: { cellWidth: 22 }, 4: { cellWidth: 26 } },
    });

    // Firmas
    let y = pdf.lastAutoTable.finalY + 6;
    if (y + 32 > alto) { pdf.addPage(); y = 15; }
    pdf.setFontSize(8).text("— : sin calificación. El promedio considera solo las actividades calificadas.", 10, y);
    y += 22;
    const tramo = (ancho - 20) / Math.max(profesores.length, 1);
    profesores.forEach((nombre, i) => {
        const x = 10 + tramo * i + tramo / 2;
        pdf.line(x - 35, y, x + 35, y);
        pdf.setFontSize(10).text(nombre, x, y + 5, { align: "center" });
        pdf.text("Docente", x, y + 10, { align: "center" });
    });

    pdf.save(`calificaciones-${nivel}.pdf`);
}

export function descargarExcel(nombreArchivo, encabezados, filas) {
    // Evita que Excel tome un texto como fórmula y usa coma decimal
    const celda = (v) => {
        let t = typeof v === "number" ? String(v).replace(".", ",") : String(v ?? "");
        if (/^[=+\-@]/.test(t)) t = "'" + t;
        return `"${t.replace(/"/g, '""')}"`;
    };
    const texto = [encabezados, ...filas].map((f) => f.map(celda).join(";")).join("\r\n");
    const enlace = document.createElement("a");
    enlace.href = URL.createObjectURL(new Blob(["\uFEFF" + texto], { type: "text/csv;charset=utf-8" }));
    enlace.download = `${nombreArchivo}.csv`;
    enlace.click();
    URL.revokeObjectURL(enlace.href);
}