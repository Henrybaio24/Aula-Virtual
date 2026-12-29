import { useEffect, useState } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../../config/firebase";
import { useAuth } from "../../contexts/AuthContext";

const inicial = { escala: 10, decimales: 2, minima: 7, pesoFormativas: 70 };
const media = (lista) => lista.reduce((s, n) => s + n.nota, 0) / lista.length;

export function useEscala() {
    const { usuario } = useAuth();
    const [config, setConfig] = useState(inicial);

    useEffect(() => {
        if (!usuario.nivelId) return;
        return onSnapshot(doc(db, "configuracion", usuario.nivelId),
            (s) => setConfig({ ...inicial, ...s.data() }));
    }, [usuario.nivelId]);

    const { escala, decimales, minima, pesoFormativas } = config;
    const factor = 10 ** decimales;

    // Las notas se guardan sobre 10 y se convierten al mostrarlas
    const convertir = (n) =>
        typeof n === "number" ? Math.round((n * escala * factor) / 10) / factor : "—";

    const promediar = (notas) => {
        if (!notas.length) return null;
        const sumativas = notas.filter((n) => n.categoria === "Sumativa");
        const formativas = notas.filter((n) => n.categoria !== "Sumativa");
        if (!sumativas.length || !formativas.length) return media(notas);
        return (media(formativas) * pesoFormativas + media(sumativas) * (100 - pesoFormativas)) / 100;
    };

    const guardar = (nueva) => setDoc(doc(db, "configuracion", usuario.nivelId), nueva);

    return { config, escala, minima, convertir, promediar, guardar };
}