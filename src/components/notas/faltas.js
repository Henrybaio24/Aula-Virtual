import { finDe } from "../ui/Comunes";

const aFecha = (f) => f?.toDate?.() ?? (f ? new Date(f) : null);

// Devuelve "entregas" y "resultados" con nota 0 para lo vencido y no hecho
export function faltas({ tareas, pruebas, entregas, resultados, estudiantes }) {
    const ahora = new Date();

    const armar = (actividades, hechas, idActividad, campoCierre, texto) =>
        actividades.flatMap((a) => {
            const cierre = aFecha(a[campoCierre]);
            if (!cierre || cierre > ahora) return [];
            return estudiantes.flatMap((u) => {
                if (u.activo === false) return [];
                // No se castiga a quien se registró después del cierre
                if (aFecha(u.fechaRegistro) > cierre) return [];
                const hecha = hechas.find(
                    (x) => x[idActividad] === a.id && x.estudianteId === u.correo,
                );
                if (hecha) {
                    // Las tareas entregadas y las pruebas enviadas esperan calificación
                    if (idActividad === "tareaId" || hecha.estado !== "en_curso")
                        return [];
                    // Sigue resolviendo (o se le reabrió)
                    if (Date.now() <= finDe(a, hecha.inicio, hecha.reabiertaHasta))
                        return [];
                }
                return [
                    {
                        id: `falta_${a.id}_${u.correo}`,
                        [idActividad]: a.id,
                        estudianteId: u.correo,
                        nota: 0,
                        comentario: texto,
                    },
                ];
            });
        });

    return {
        tareas: armar(tareas, entregas, "tareaId", "fechaLimite", "No entregó"),
        pruebas: armar(pruebas, resultados, "pruebaId", "cierra", "No rindió"),
    };
}