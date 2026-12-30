import { Component, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { aviso } from "./components/ui/Alertas";

window.alert = (texto) => aviso(texto);

// Si algo falla, muestra un mensaje en vez de la pantalla negra
class Protector extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="min-h-dvh flex flex-col items-center justify-center gap-4 p-4 text-center">
        <p className="text-xl font-bold">
          Algo falló. Recarga para continuar.
        </p>
        <button
          onClick={() => location.reload()}
          className="rounded-full bg-[#0F5A3A] px-6 py-3 cursor-pointer"
        >
          Recargar
        </button>
        <p className="text-xs opacity-60 break-all">
          {this.state.error.message}
        </p>
      </main>
    );
  }
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Protector>
      <App />
    </Protector>
  </StrictMode>,
);