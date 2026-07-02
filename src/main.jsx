import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import FrontiereErreur from "./Components/FrontiereErreur";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <FrontiereErreur>
      <App />
    </FrontiereErreur>
  </StrictMode>,
);

// Anti-copie léger : désactive le menu contextuel (clic droit / appui long).
// Déplacé du HTML inline vers ici pour permettre une CSP stricte (sans script inline).
document.addEventListener("contextmenu", (e) => e.preventDefault());

// Enregistrement du service worker (PWA) — si supporté par le navigateur.
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((err) => {
      // Échec silencieux : l'app reste 100% fonctionnelle sans le SW.
      console.warn("Service worker non enregistré:", err);
    });
  });
}
