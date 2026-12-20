import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { armI18n, armLang } from "./armadio/i18n-core.js";

// Lingua dell'interfaccia: italiano o inglese (vedi armadio/i18n-core.js)
const lang = armLang();
(window as any).__armLang = lang;
document.documentElement.lang = lang;

async function boot() {
  if (lang === "en") {
    const dict = (await import("./armadio/en.json")).default as Record<string, string>;
    const i18n = armI18n(dict);
    (window as any).__armTr = i18n.tr;
    // anche i testi disegnati nelle immagini da condividere
    const C = CanvasRenderingContext2D.prototype, fill = C.fillText, measure = C.measureText;
    C.fillText = function (t: string, ...a: any[]) { return (fill as any).call(this, i18n.tr(t), ...a); };
    C.measureText = function (t: string) { return measure.call(this, i18n.tr(t)); };
    i18n.start();
  }
  createRoot(document.getElementById("root")!).render(<App />);
}
boot();
