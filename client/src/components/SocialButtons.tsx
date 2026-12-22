import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { socialLogin } from "@/lib/auth";

/**
 * Pulsanti "Continua con Apple" e "Continua con Google".
 * - Nell'app degli store usa il plugin nativo @capgo/capacitor-social-login (vedi DA-FARE).
 * - Nella versione web usa i pulsanti ufficiali di Google (Identity Services) e di Apple (Sign in with Apple JS).
 * Il server controlla sempre il token ricevuto (server/social.ts).
 */
type Provider = "google" | "apple";
type Cfg = { google: { webClientId: string | null } | null; apple: { webClientId: string | null } | null; invite?: boolean };
type Pending = { provider: Provider; idToken: string; name?: string };

const w = window as any;
const nativeSocial = () => w.Capacitor?.isNativePlatform?.() && w.Capacitor?.Plugins?.SocialLogin;

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement("script");
    s.src = src; s.async = true; s.onload = () => resolve(); s.onerror = () => reject(new Error("Script non caricato"));
    document.head.appendChild(s);
  });
}

async function getToken(provider: Provider, cfg: Cfg): Promise<{ idToken: string; name?: string }> {
  const native = nativeSocial();
  if (native) {
    // Plugin nativo: id token firmato da Apple o Google
    const r = await native.login({ provider, options: provider === "apple" ? { scopes: ["email", "name"] } : { scopes: ["email", "profile"] } });
    const res = r?.result || {};
    const p = res.profile || {};
    const name = [p.givenName, p.familyName].filter(Boolean).join(" ") || p.name || undefined;
    if (!res.idToken) throw new Error("Accesso annullato");
    return { idToken: res.idToken, name };
  }
  if (provider === "google") {
    const clientId = cfg.google?.webClientId;
    if (!clientId) throw new Error("Accesso con Google disponibile nell'app per telefono");
    await loadScript("https://accounts.google.com/gsi/client");
    return new Promise((resolve, reject) => {
      w.google.accounts.id.initialize({ client_id: clientId, callback: (r: any) => (r?.credential ? resolve({ idToken: r.credential }) : reject(new Error("Accesso annullato"))) });
      w.google.accounts.id.prompt((n: any) => { if (n?.isNotDisplayed?.() || n?.isSkippedMoment?.()) reject(new Error("Google non ha aperto la finestra di accesso: riprova o usa email e password")); });
    });
  }
  const clientId = cfg.apple?.webClientId;
  if (!clientId) throw new Error("Accesso con Apple disponibile nell'app per telefono");
  await loadScript("https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/it_IT/appleid.auth.js");
  w.AppleID.auth.init({ clientId, scope: "name email", redirectURI: location.origin + "/", usePopup: true });
  const r = await w.AppleID.auth.signIn();
  const n = r?.user?.name || {};
  return { idToken: r?.authorization?.id_token, name: [n.firstName, n.lastName].filter(Boolean).join(" ") || undefined };
}

const AppleLogo = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><path d="M16.37 12.6c-.02-2.3 1.88-3.4 1.96-3.46-1.07-1.56-2.73-1.78-3.32-1.8-1.41-.14-2.76.83-3.47.83-.72 0-1.82-.81-2.99-.79-1.54.02-2.96.9-3.75 2.27-1.6 2.78-.41 6.89 1.15 9.15.76 1.1 1.67 2.34 2.86 2.3 1.15-.05 1.58-.74 2.97-.74 1.38 0 1.77.74 2.98.72 1.23-.02 2.02-1.12 2.77-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.39-.92-2.41-3.67zM14.1 5.86c.63-.77 1.06-1.83.94-2.89-.91.04-2.02.61-2.67 1.37-.59.68-1.1 1.76-.96 2.8 1.01.08 2.05-.52 2.69-1.28z" /></svg>
);
const GoogleLogo = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.63h6.45a5.5 5.5 0 0 1-2.39 3.62v3h3.87c2.26-2.09 3.57-5.16 3.57-8.8z" /><path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.95H1.28v3.09A12 12 0 0 0 12 24z" /><path fill="#FBBC05" d="M5.27 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.37-2.29V6.62H1.28a12 12 0 0 0 0 10.76l3.99-3.09z" /><path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.43-3.43A11.97 11.97 0 0 0 12 0 12 12 0 0 0 1.28 6.62l3.99 3.09C6.22 6.88 8.87 4.77 12 4.77z" /></svg>
);

export default function SocialButtons({ onError }: { onError: (msg: string | null) => void }) {
  const [cfg, setCfg] = useState<Cfg | null>(null);
  const [busy, setBusy] = useState<Provider | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [accept, setAccept] = useState(false);
  const [age, setAge] = useState(false);
  const [code, setCode] = useState("");

  useEffect(() => {
    fetch("/api/auth/providers", { credentials: "include" }).then((r) => (r.ok ? r.json() : null)).then(setCfg).catch(() => setCfg(null));
  }, []);

  const finish = async (p: Pending, acceptTerms?: boolean) => {
    try {
      await socialLogin({ ...p, acceptTerms, ageOk: acceptTerms, inviteCode: code.trim() || undefined });
      // Il componente App mostra l'app non appena l'utente risulta collegato
    } catch (e: any) {
      if (e?.needTerms) { setPending(p); onError(acceptTerms ? e.message : null); }
      else onError(e?.message || "Accesso non riuscito. Riprova.");
      setBusy(null);
    }
  };

  const start = async (provider: Provider) => {
    if (!cfg) return;
    onError(null); setBusy(provider);
    try {
      const t = await getToken(provider, cfg);
      if (!t.idToken) throw new Error("Accesso annullato");
      await finish({ provider, ...t });
    } catch (e: any) {
      const m = String(e?.message || "");
      onError(/annull|cancel|popup_closed/i.test(m) ? null : m || "Accesso non riuscito. Riprova.");
      setBusy(null);
    }
  };

  if (!cfg || (!cfg.apple && !cfg.google)) return null;

  if (pending) {
    return (
      <div className="space-y-3 rounded-lg border p-4" data-testid="social-terms">
        <p className="text-sm font-medium">Ultimo passo per creare il tuo account</p>
        {cfg?.invite && (
          <div className="space-y-1">
            <Label htmlFor="socialInvite" className="text-sm">Codice di invito</Label>
            <input id="socialInvite" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Il codice che ti è stato dato" className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-base" data-testid="input-social-invite" />
          </div>
        )}
        <div className="flex items-start gap-2">
          <Checkbox id="socialAge" checked={age} onCheckedChange={(v) => setAge(v === true)} className="mt-0.5" />
          <Label htmlFor="socialAge" className="text-sm font-normal leading-snug">Ho almeno 14 anni</Label>
        </div>
        <div className="flex items-start gap-2">
          <Checkbox id="socialTerms" checked={accept} onCheckedChange={(v) => setAccept(v === true)} className="mt-0.5" />
          <Label htmlFor="socialTerms" className="text-sm font-normal leading-snug">
            Accetto i <Link href="/terms" className="underline">Termini</Link> e la{" "}
            <Link href="/privacy" className="underline">Privacy Policy</Link>, incluso l'invio delle foto a OpenAI per l'analisi dei capi.
          </Label>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" className="flex-1" onClick={() => { setPending(null); setAccept(false); setAge(false); setCode(""); setBusy(null); }}>Annulla</Button>
          <Button type="button" className="flex-1" disabled={!accept || !age || (!!cfg?.invite && !code.trim()) || !!busy} onClick={() => { setBusy(pending.provider); finish(pending, true); }} data-testid="button-social-continue">
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Crea account
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {cfg.apple && (
        <Button type="button" className="w-full h-11 bg-black text-white hover:bg-black/90" disabled={!!busy} onClick={() => start("apple")} data-testid="button-apple">
          {busy === "apple" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <span className="mr-2"><AppleLogo /></span>}Continua con Apple
        </Button>
      )}
      {cfg.google && (
        <Button type="button" variant="outline" className="w-full h-11 bg-white text-[#1f1f1f] hover:bg-white/90" disabled={!!busy} onClick={() => start("google")} data-testid="button-google">
          {busy === "google" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <span className="mr-2"><GoogleLogo /></span>}Continua con Google
        </Button>
      )}
      <div className="flex items-center gap-3 py-1 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />oppure con email<span className="h-px flex-1 bg-border" /></div>
    </div>
  );
}
