import { useEffect, useState } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";

const inicial = { escala: 10, decimales: 2, minima: 7, pesoFormativas: 70 };
const media = (lista) => lista.reduce((s, n) => s + n.nota, 0) / lista.length;

export const promediarNotas = (notas, pesoFormativas) => {
    if (!notas.length) return null;
    const sum = notas.filter((n) => n.categoria === "Sumativa");
    const form = notas.filter((n) => n.categoria !== "Sumativa");
    if (!sum.length || !form.length) return media(notas);
    return (media(form) * pesoFormativas + media(sum) * (100 - pesoFormativas)) / 100;
};

export const convertirNota = (n, { escala, decimales }) => {
    const factor = 10 ** decimales;
    return typeof n === "number" ? Math.round((n * escala * factor) / 10) / factor : "—";
};

export function useEscala() {
    const { usuario } = useAuth();
    const [config, setConfig] = useState(inicial);

    useEffect(() => {
        if (!usuario.nivelId) return;
        return onSnapshot(doc(db, "configuracion", usuario.nivelId),
            (s) => setConfig({ ...inicial, ...s.data() }));
    }, [usuario.nivelId]);

    const { escala, minima, pesoFormativas } = config;

    const convertir = (n) => convertirNota(n, config);
    const promediar = (notas) => promediarNotas(notas, pesoFormativas);

    const guardar = (nueva) => setDoc(doc(db, "configuracion", usuario.nivelId), nueva);

    return { config, escala, minima, convertir, promediar, guardar };
}