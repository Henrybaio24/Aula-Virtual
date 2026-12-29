import {
  BarChart3,
  CheckSquare,
  ExternalLink,
  Eye,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Trash2,
} from "lucide-react";
import Boton from "./Boton";

const tipos = {
  ver: [Eye, "azul"],
  abrir: [ExternalLink, "azul"],
  editar: [Pencil, "caqui"],
  eliminar: [Trash2, "rojo"],
  calificar: [CheckSquare, "verde"],
  resultados: [BarChart3, "verde"],
  estado: [Power, "caqui"],
  reintento: [RotateCcw, "caqui"],
  agregar: [Plus, "azul"],
};

// Botón pequeño con ícono. Con href se comporta como enlace
export default function Accion({ tipo, children, ...props }) {
  const [Icono, color] = tipos[tipo];

  return (
    <Boton color={color} tamano="chico" {...props}>
      <Icono size={14} /> {children}
    </Boton>
  );
}