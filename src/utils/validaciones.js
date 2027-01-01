import { z } from "zod";

export const esquemaCorreo = z
    .string()
    .trim()
    .toLowerCase()
    .max(100, "El correo no puede superar los 100 caracteres.")
    .refine(
        (v) => v === "" || z.string().email().safeParse(v).success,
        "El correo no tiene un formato válido (ej: nombre@gmail.com).",
    );

export const esquemaDiagnosticoInicial = z.object({
    nombre: z
        .string()
        .trim()
        .transform((v) => v.replace(/\s+/g, " "))
        .pipe(
            z
                .string()
                .min(3, "Escribe tus apellidos y nombres (mínimo 3 caracteres).")
                .max(80, "El nombre no puede superar los 80 caracteres."),
        ),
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

const textoFecha = (etiqueta) =>
    z
        .string()
        .trim()
        .regex(/^\d{4}-\d{2}-\d{2}$/, `Elige una fecha válida para ${etiqueta}.`);

export const esquemaPeriodoInicio = z.object({
    nombre: z
        .string()
        .trim()
        .transform((v) => v.replace(/\s+/g, " ").replaceAll("/", "-"))
        .pipe(
            z
                .string()
                .min(3, "Escribe un nombre de periodo (mínimo 3 caracteres).")
                .max(40, "El nombre del periodo no puede superar los 40 caracteres."),
        ),
    inicio: textoFecha("el inicio"),
});

export const esquemaPeriodoCierre = esquemaPeriodoInicio
    .extend({
        fin: textoFecha("el fin"),
    })
    .refine((d) => d.fin >= d.inicio, {
        message: "La fecha de fin no puede ser antes del inicio.",
        path: ["fin"],
    });

export const esquemaClase = z
    .object({
        titulo: z
            .string()
            .trim()
            .transform((v) => v.replace(/\s+/g, " "))
            .pipe(
                z
                    .string()
                    .min(3, "Escribe el título de la clase (mínimo 3 caracteres).")
                    .max(80, "El título no puede superar los 80 caracteres."),
            ),
        inicio: textoFecha("el inicio"),
        fin: textoFecha("el fin"),
    })
    .refine((d) => d.fin >= d.inicio, {
        message: "La fecha de fin no puede ser antes de la fecha de inicio.",
        path: ["fin"],
    });

const numero = (esquema) =>
    z.preprocess((v) => (typeof v === "string" && !v.trim() ? undefined : v), esquema);

export const esquemaConfiguracion = z
    .object({
        escala: numero(z.coerce
            .number({ error: "La nota máxima debe ser un número." })
            .min(1, "La nota máxima debe ser al menos 1.")
            .max(1000, "La nota máxima no puede superar 1000.")),
        minima: numero(z.coerce
            .number({ error: "La nota mínima debe ser un número." })
            .min(0, "La nota mínima no puede ser negativa.")
            .max(1000, "La nota mínima no puede superar 1000.")),
        decimales: numero(z.coerce
            .number({ error: "Elige los decimales." })
            .int("Los decimales deben ser 0, 1 o 2.")
            .min(0, "Los decimales deben ser 0, 1 o 2.")
            .max(2, "Los decimales deben ser 0, 1 o 2.")),
        pesoFormativas: numero(z.coerce
            .number({ error: "El porcentaje debe ser un número." })
            .min(0, "El porcentaje no puede ser menor a 0.")
            .max(100, "El porcentaje no puede superar 100.")),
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
        (v) => v === "" || (v.startsWith("https://") && z.string().url().safeParse(v).success),
        "El enlace debe ser una URL válida y empezar con https://",
    );

export const esquemaSeccion = z.object({
    titulo: z
        .string()
        .trim()
        .transform((v) => v.replace(/\s+/g, " "))
        .pipe(
            z
                .string()
                .min(3, "Escribe un título (mínimo 3 caracteres).")
                .max(100, "El título no puede superar los 100 caracteres."),
        ),
    texto: z
        .string()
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
    titulo: z
        .string()
        .trim()
        .transform((v) => v.replace(/\s+/g, " "))
        .pipe(
            z
                .string()
                .min(3, "Escribe un título (mínimo 3 caracteres).")
                .max(100, "El título no puede superar los 100 caracteres."),
        ),
    descripcion: z
        .string()
        .trim()
        .min(5, "Escribe las instrucciones de la tarea (mínimo 5 caracteres).")
        .max(2000, "Las instrucciones no pueden superar los 2000 caracteres."),
    fechaLimite: z
        .string()
        .trim()
        .min(1, "Elige la fecha límite.")
        .refine((v) => !Number.isNaN(Date.parse(v)), "La fecha límite no es válida.")
        .transform((v) => new Date(v)),
    categoria: z.enum(["Formativa", "Sumativa"], {
        error: () => ({ message: "Elige una categoría válida." }),
    }),
});

export const esquemaNombreSimple = z.object({
    nombre: z
        .string()
        .trim()
        .transform((v) => v.replace(/\s+/g, " "))
        .pipe(
            z
                .string()
                .min(1, "El nombre es obligatorio.")
                .max(80, "El nombre no puede superar los 80 caracteres."),
        ),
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
        nombre: z
            .string()
            .trim()
            .transform((v) => v.replace(/\s+/g, " "))
            .pipe(
                z
                    .string()
                    .min(6, "Escribe apellidos y nombres (mínimo 6 caracteres).")
                    .max(80, "El nombre no puede superar los 80 caracteres."),
            ),
        correo: esquemaCorreo.refine((v) => v !== "", "El correo es obligatorio."),
        rol: z.enum(["estudiante", "profesor", "asistente"], {
            error: () => ({ message: "Elige un rol válido." }),
        }),
        nivelId: z.string().optional(),
        curso: z.string().optional(),
        paralelo: z.string().optional(),
        especialidad: z.string().optional(),
        gestor: z.any().optional(),
    })
    .superRefine((d, ctx) => {
        if (d.rol !== "asistente" && !d.nivelId) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "Elige un nivel.",
                path: ["nivelId"],
            });
        }
        if (d.rol === "estudiante") {
            if (!d.curso) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "Elige un curso.",
                    path: ["curso"],
                });
            }
            if (!d.paralelo) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "Elige un paralelo.",
                    path: ["paralelo"],
                });
            }
        }
    });

export const esquemaPrueba = z
    .object({
        titulo: z
            .string()
            .trim()
            .transform((v) => v.replace(/\s+/g, " "))
            .pipe(
                z
                    .string()
                    .min(3, "Escribe el nombre de la prueba (mínimo 3 caracteres).")
                    .max(100, "El nombre no puede superar los 100 caracteres."),
            ),
        minutos: z.coerce
            .number({ error: "Los minutos deben ser un número." })
            .int("Los minutos deben ser un número entero.")
            .min(1, "La prueba debe durar al menos 1 minuto.")
            .max(600, "Los minutos no pueden superar 600."),
        diagnostico: z.boolean().optional(),
        categoria: z.enum(["Formativa", "Sumativa"]).optional(),
        abre: z.string().optional(),
        cierra: z.string().optional(),
        sobre: z.string().optional(),
    })
    .superRefine((d, ctx) => {
        if (!d.diagnostico) {
            if (!d.abre || Number.isNaN(Date.parse(d.abre))) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "Elige una fecha de apertura válida.",
                    path: ["abre"],
                });
            }
            if (!d.cierra || Number.isNaN(Date.parse(d.cierra))) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "Elige una fecha de cierre válida.",
                    path: ["cierra"],
                });
            }
            if (d.abre && d.cierra && new Date(d.cierra) <= new Date(d.abre)) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "La hora de cierre debe ser posterior a la de apertura.",
                    path: ["cierra"],
                });
            }
        }
        if (d.diagnostico && d.sobre && d.sobre.trim() !== "") {
            const n = Number(d.sobre);
            if (Number.isNaN(n) || n < 1 || n > 1000) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "El valor 'Calificar sobre' debe estar entre 1 y 1000.",
                    path: ["sobre"],
                });
            }
        }
    });