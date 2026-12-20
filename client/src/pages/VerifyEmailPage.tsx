import { useEffect, useState } from "react";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Pagina aperta dal link nell'email: conferma l'indirizzo. */
export default function VerifyEmailPage() {
  const [state, setState] = useState<"busy" | "ok" | "err">("busy");
  const [msg, setMsg] = useState("");
  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token") || "";
    fetch("/api/auth/verify", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ token }) })
      .then(async (r) => { const j = await r.json().catch(() => ({})); if (r.ok) setState("ok"); else { setState("err"); setMsg(j.error || "Il link non è valido."); } })
      .catch(() => { setState("err"); setMsg("Qualcosa è andato storto. Riprova."); });
  }, []);
  return (
    <div className="max-w-md mx-auto px-6 py-16 text-center space-y-4">
      {state === "busy" && <><Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" /><p>Controllo il link…</p></>}
      {state === "ok" && <><CheckCircle2 className="h-10 w-10 mx-auto text-green-600" /><h1 className="text-2xl font-serif">Email confermata</h1><p className="text-muted-foreground">Grazie! Ora puoi usare tutte le funzioni di Armadio.</p></>}
      {state === "err" && <><XCircle className="h-10 w-10 mx-auto text-destructive" /><h1 className="text-2xl font-serif">Non riesco a confermare</h1><p className="text-muted-foreground">{msg}</p></>}
      {state !== "busy" && <Button onClick={() => (window.location.href = "/")} data-testid="button-open-app">Apri Armadio</Button>}
    </div>
  );
}
