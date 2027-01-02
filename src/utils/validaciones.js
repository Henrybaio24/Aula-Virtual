import { z } from "zod";

// ---------- Piezas reutilizables ----------

const textoLimpio = z
    .string()
    .trim()
    .transform((v) => v.normalize("NFC").replace(/\s+/g, " "));

const texto = (min, max, mensajeMin, mensajeMax) =>
    textoLimpio.pipe(z.string().min(min, mensajeMin).max(max, mensajeMax));

// Solo letras (con tildes y ñ), separadas por espacio, guion o apóstrofo
const nombrePersona = (min, mensajeMin) =>
    textoLimpio.pipe(
        z
            .string()
            .min(min, mensajeMin)
            .max(80, "El nombre no puede superar los 80 caracteres.")
            .regex(/^\p{L}+(?:[ '’-]\p{L}+)*$/u, "El nombre solo puede contener letras y espacios."),
    );

// Acepta un número o un texto como "7", "7.5" o "7,5". Rechaza null, true, [], "1e3", "0x10".
const numero = ({ etiqueta, min, max, entero = false }) => {
    let esquema = z
        .number({ error: `${etiqueta} debe ser un número.` })
        .min(min, `${etiqueta} no puede ser menor que ${min}.`)
        .max(max, `${etiqueta} no puede ser mayor que ${max}.`);
    if (entero) esquema = esquema.int(`${etiqueta} debe ser un número entero.`);
    return z.preprocess((v) => {
        if (typeof v !== "string") return v;
        const t = v.trim();
        return /^-?\d+([.,]\d+)?$/.test(t) ? Number(t.replace(",", ".")) : t;
    }, esquema);
};

// Fecha real en formato AAAA-MM-DD (rechaza 2026-02-31)
const textoFecha = (etiqueta) =>
    z.string().trim().pipe(z.iso.date(`Elige una fecha válida para ${etiqueta}.`));

// Fecha sola o con hora (la de un input datetime-local)
const esFechaHora = (v) => {
    const [fecha, hora, ...resto] = v.split("T");
    if (resto.length || !z.iso.date().safeParse(fecha).success) return false;
    return (
        hora === undefined ||
        /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d+)?)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d)?$/.test(hora)
    );
};

// ---------- Esquemas ----------

export const esquemaCorreo = z
    .string()
    .trim()
    .toLowerCase()
    .max(100, "El correo no puede superar los 100 caracteres.")
    .refine(
        (v) => v === "" || z.email().safeParse(v).success,
        "El correo no tiene un formato válido (ej: nombre@gmail.com).",
    );

export const esquemaDiagnosticoInicial = z.object({
    nombre: nombrePersona(10, "Escribe tus apellidos y nombres (mínimo 10 caracteres)."),
    correo: esquemaCorreo,
    curso: z.string().min(1, "Elige tu curso."),
    paralelo: z.string().min(1, "Elige tu paralelo."),
});

export function validarConZod(esquema, datos) {
    const res = esquema.safeParse(datos);
    if (!res.success) {
        return { ok: false, error: res.error.issues[0].message };
    }
    return { ok: true, datos: res.data };
}

export const esquemaCodigo = z
    .string()
    .trim()
    .toUpperCase()
    .transform((v) => v.replace(/[^A-Z0-9]/g, ""))
    .pipe(
        z
            .string()
            .min(6, "El código debe tener al menos 6 caracteres.")
            .max(12, "El código no puede superar los 12 caracteres."),
    );

export const esquemaPeriodoInicio = z.object({
    nombre: textoLimpio
        .transform((v) => v.replaceAll("/", "-"))
        .pipe(
            z
                .string()
                .min(3, "Escribe un nombre de periodo (mínimo 3 caracteres).")
                .max(40, "El nombre del periodo no puede superar los 40 caracteres."),
        ),
    inicio: textoFecha("el inicio"),
});

export const esquemaPeriodoCierre = esquemaPeriodoInicio
    .extend({ fin: textoFecha("el fin") })
    .refine((d) => d.fin >= d.inicio, {
        message: "La fecha de fin no puede ser antes del inicio.",
        path: ["fin"],
    });

export const esquemaClase = z
    .object({
        titulo: texto(3, 80,
            "Escribe el título de la clase (mínimo 3 caracteres).",
            "El título no puede superar los 80 caracteres."),
        inicio: textoFecha("el inicio"),
        fin: textoFecha("el fin"),
    })
    .refine((d) => d.fin >= d.inicio, {
        message: "La fecha de fin no puede ser antes de la fecha de inicio.",
        path: ["fin"],
    });

export const esquemaConfiguracion = z
    .object({
        escala: numero({ etiqueta: "La nota máxima", min: 1, max: 1000 }),
        minima: numero({ etiqueta: "La nota mínima", min: 0, max: 1000 }),
        decimales: numero({ etiqueta: "La cantidad de decimales", min: 0, max: 2, entero: true }),
        pesoFormativas: numero({ etiqueta: "El porcentaje", min: 0, max: 100 }),
    })
    .refine((d) => d.minima <= d.escala, {
        message: "La nota para aprobar no puede ser mayor que la nota máxima.",
        path: ["minima"],
    });

export const esquemaEnlace = z
    .string()
    .trim()
    .max(300, "El enlace no puede superar los 300 caracteres.")
    .refine(
        (v) => v === "" || (v.startsWith("https://") && z.url().safeParse(v).success),
        "El enlace debe ser una URL válida y empezar con https://",
    );

export const esquemaSeccion = z.object({
    titulo: texto(3, 100,
        "Escribe un título (mínimo 3 caracteres).",
        "El título no puede superar los 100 caracteres."),
    // Ojo: esto no limpia el HTML. Sanitízalo antes de mostrarlo.
    texto: z
        .string()
        .max(20000, "El contenido es demasiado largo.")
        .refine(
            (v) => v.replace(/<[^>]*>|&nbsp;/g, "").trim().length > 0,
            "Escribe el contenido de la sección.",
        ),
    enlace: esquemaEnlace,
});

export const esquemaEnlaceObligatorio = esquemaEnlace.refine(
    (v) => v.length > 0,
    "Pega el enlace de tu entrega.",
);

export const esquemaTarea = z.object({
    titulo: texto(3, 100,
        "Escribe un título (mínimo 3 caracteres).",
        "El título no puede superar los 100 caracteres."),
    descripcion: z
        .string()
        .trim()
        .min(5, "Escribe las instrucciones de la tarea (mínimo 5 caracteres).")
        .max(2000, "Las instrucciones no pueden superar los 2000 caracteres."),
    fechaLimite: z
        .string()
        .trim()
        .min(1, "Elige la fecha límite.")
        .refine(esFechaHora, "La fecha límite no es válida.")
        // Si no trae hora, vence al final de ese día (hora local)
        .transform((v) => new Date(v.includes("T") ? v : `${v}T23:59:59`)),
    categoria: z.enum(["Formativa", "Sumativa"], { error: "Elige una categoría válida." }),
});

export const esquemaNombreSimple = z.object({
    nombre: texto(1, 80,
        "El nombre es obligatorio.",
        "El nombre no puede superar los 80 caracteres."),
});

export const esquemaNivel = esquemaNombreSimple.extend({
    descripcion: z
        .string()
        .trim()
        .max(500, "La descripción no puede superar los 500 caracteres.")
        .optional(),
});

export const esquemaUsuario = esquemaNombreSimple
    .extend({
        nombre: nombrePersona(6, "Escribe apellidos y nombres (mínimo 6 caracteres)."),
        correo: esquemaCorreo.refine((v) => v !== "", "El correo es obligatorio."),
        rol: z.enum(["estudiante", "profesor", "asistente"], { error: "Elige un rol válido." }),
        nivelId: z.string().optional(),
        curso: z.string().optional(),
        paralelo: z.string().optional(),
        especialidad: z.string().optional(),
        gestor: z.any().optional(), // Pendiente: definir su forma real
    })
    .superRefine((d, ctx) => {
        const exigir = (campo, message) => {
            if (!d[campo]) ctx.addIssue({ code: "custom", message, path: [campo] });
        };
        if (d.rol !== "asistente") exigir("nivelId", "Elige un nivel.");
        if (d.rol === "estudiante") {
            exigir("curso", "Elige un curso.");
            exigir("paralelo", "Elige un paralelo.");
        }
    });

export const esquemaPrueba = z
    .object({
        titulo: texto(3, 100,
            "Escribe el nombre de la prueba (mínimo 3 caracteres).",
            "El nombre no puede superar los 100 caracteres."),
        minutos: numero({ etiqueta: "Los minutos", min: 1, max: 600, entero: true }),
        diagnostico: z.boolean().optional(),
        categoria: z.enum(["Formativa", "Sumativa"], { error: "Elige una categoría válida." }).optional(),
        abre: z.string().optional(),
        cierra: z.string().optional(),
        sobre: z.union([z.string(), z.number()]).optional(),
    })
    .superRefine((d, ctx) => {
        const error = (campo, message) => ctx.addIssue({ code: "custom", message, path: [campo] });
        if (!d.diagnostico) {
            if (!d.categoria) error("categoria", "Elige una categoría.");
            const abreOk = !!d.abre && esFechaHora(d.abre);
            const cierraOk = !!d.cierra && esFechaHora(d.cierra);
            if (!abreOk) error("abre", "Elige una fecha de apertura válida.");
            if (!cierraOk) error("cierra", "Elige una fecha de cierre válida.");
            if (abreOk && cierraOk && new Date(d.cierra) <= new Date(d.abre)) {
                error("cierra", "La hora de cierre debe ser posterior a la de apertura.");
            }
        } else if (d.sobre !== undefined && String(d.sobre).trim() !== "") {
            const r = numero({ etiqueta: "'Calificar sobre'", min: 1, max: 1000 }).safeParse(d.sobre);
            if (!r.success) error("sobre", r.error.issues[0].message);
        }
    });