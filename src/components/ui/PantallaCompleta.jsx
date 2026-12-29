import BotonVolver from "./BotonVolver";

export default function PantallaCompleta({
  volver = "Volver",
  alVolver,
  ancho = "max-w-3xl",
  children,
}) {
  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-[#121212] text-[#F7E9CC]">
      <div className={`${ancho} mx-auto p-4 flex flex-col gap-4`}>
        <BotonVolver texto={volver} onClick={alVolver} />
        {children}
      </div>
    </div>
  );
}
