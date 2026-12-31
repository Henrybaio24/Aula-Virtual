import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../../config/firebase";

export default function usePendientes({ rol, nivelId }, diagOculto) {
    const [total, setTotal] = useState({});
    const verDiag = rol === "admin" || (rol === "profesor" && !diagOculto);

    useEffect(() => {
        const contar = (seccion, consulta, filtro = () => true) =>
            onSnapshot(consulta, (s) =>
                setTotal((t) => ({ ...t, [seccion]: s.docs.filter(filtro).length })),
            );
        const del = (nombre, campo, valor) =>
            query(
                collection(db, nombre),
                where("nivelId", "==", nivelId),
                where(campo, "==", valor),
            );

        const bajas = [];
        if (rol === "profesor" && nivelId)
            bajas.push(
                contar("Entregas", del("entregasTareas", "calificado", false)),
                contar("Clases", del("resultadosPruebas", "estado", "pendiente_revision")),
            );
        if (verDiag)
            bajas.push(
                contar("Diagnóstico", collection(db, "aspirantes"), (d) => !d.data().nivelId),
            );
        return () => bajas.forEach((baja) => baja());
    }, [rol, nivelId, verDiag]);

    return verDiag ? total : { ...total, Diagnóstico: 0 };
}