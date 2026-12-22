import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { Shirt, Loader2, Eye, EyeOff, ArrowLeft, MailCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { login, register, forgotPassword, setDemoResetToken } from "@/lib/auth";
import SocialButtons from "@/components/SocialButtons";

type Mode = "login" | "register" | "forgot";

export default function AuthPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [ageOk, setAgeOk] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [inviteNeeded, setInviteNeeded] = useState(false);
  useEffect(() => {
    fetch("/api/auth/providers", { credentials: "include" }).then((r) => (r.ok ? r.json() : null)).then((c) => setInviteNeeded(!!c?.invite)).catch(() => {});
  }, []);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [forgotSent, setForgotSent] = useState<{ message: string; demoToken?: string } | null>(null);
  const [, navigate] = useLocation();

  const isRegister = mode === "register";
  const isForgot = mode === "forgot";

  const switchMode = (next: string) => {
    setMode(next as Mode);
    setError(null);
    setForgotSent(null);
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) return setError("Inserisci la tua email.");
    setLoading(true);
    try {
      setForgotSent(await forgotPassword(email));
    } catch (err: any) {
      setError(err?.message || "Qualcosa è andato storto. Riprova.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isRegister) {
      if (!displayName.trim()) return setError("Inserisci il tuo nome.");
      if (password.length < 8) return setError("La password deve avere almeno 8 caratteri.");
      if (inviteNeeded && !inviteCode.trim()) return setError("Inserisci il codice di invito.");
      if (!ageOk) return setError("Per usare Armadio devi avere almeno 14 anni.");
      if (!acceptTerms) return setError("Per creare l'account devi accettare Termini e Privacy Policy.");
    }

    setLoading(true);
    try {
      if (isRegister) {
        await register({ email, password, displayName: displayName.trim(), acceptTerms, ageOk, inviteCode: inviteCode.trim() || undefined });
      } else {
        await login(email, password);
      }
      // Il componente App mostra l'app non appena l'utente risulta collegato
    } catch (err: any) {
      setError(err?.message || "Qualcosa è andato storto. Riprova.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-full flex flex-col items-center justify-center px-5 py-10 bg-background">
      <div className="w-full max-w-sm space-y-8">
        {/* Logo */}
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
            <Shirt className="h-7 w-7" />
          </div>
          <div>
            <h1 className="font-serif text-4xl font-normal text-foreground">Armadio</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {isForgot
                ? "Recupera l'accesso al tuo account"
                : isRegister
                  ? "Crea il tuo account per iniziare"
                  : "Accedi al tuo armadio"}
            </p>
          </div>
        </div>

        {isForgot ? (
          <Card>
            <CardContent className="pt-6 space-y-5">
              {forgotSent ? (
                <div className="space-y-4 text-sm" data-testid="text-forgot-sent">
                  <div className="flex items-start gap-3">
                    <MailCheck className="h-5 w-5 shrink-0 mt-0.5" />
                    <p>{forgotSent.message} Controlla anche la cartella spam. Il link vale 1 ora.</p>
                  </div>
                  {forgotSent.demoToken && (
                    <Button
                      className="w-full"
                      onClick={() => {
                        setDemoResetToken(forgotSent.demoToken!);
                        navigate("/reset-password");
                      }}
                      data-testid="button-open-demo-link"
                    >
                      Apri il link ricevuto (demo)
                    </Button>
                  )}
                </div>
              ) : (
                <form onSubmit={handleForgot} className="space-y-4" noValidate>
                  <p className="text-sm text-muted-foreground">
                    Inserisci l'email del tuo account: ti invieremo un link per scegliere una nuova password.
                  </p>
                  <div className="space-y-2">
                    <Label htmlFor="forgot-email">Email</Label>
                    <Input
                      id="forgot-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nome@esempio.it"
                      className="text-base"
                      data-testid="input-forgot-email"
                    />
                  </div>
                  {error && (
                    <p role="alert" className="text-sm font-medium text-destructive">{error}</p>
                  )}
                  <Button type="submit" className="w-full h-11" disabled={loading} data-testid="button-forgot-submit">
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Invia il link
                  </Button>
                </form>
              )}
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="flex items-center gap-2 text-sm font-medium"
                data-testid="button-back-login"
              >
                <ArrowLeft className="h-4 w-4" />
                Torna all'accesso
              </button>
            </CardContent>
          </Card>
        ) : (
        <Card>
          <CardContent className="pt-6 space-y-5">
            <Tabs value={mode} onValueChange={switchMode}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login" data-testid="tab-login">Accedi</TabsTrigger>
                <TabsTrigger value="register" data-testid="tab-register">Registrati</TabsTrigger>
              </TabsList>
            </Tabs>

            <SocialButtons onError={setError} />
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {isRegister && (
                <div className="space-y-2">
                  <Label htmlFor="displayName">Nome</Label>
                  <Input
                    id="displayName"
                    autoComplete="name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Come vuoi essere chiamato"
                    className="text-base"
                    data-testid="input-name"
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nome@esempio.it"
                  className="text-base"
                  data-testid="input-email"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={isRegister ? "new-password" : "current-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isRegister ? "Almeno 8 caratteri" : ""}
                    className="text-base pr-11"
                    data-testid="input-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground"
                    aria-label={showPassword ? "Nascondi password" : "Mostra password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {!isRegister && (
                <div className="-mt-1 text-right">
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="text-sm underline underline-offset-2 text-muted-foreground hover:text-foreground"
                    data-testid="link-forgot-password"
                  >
                    Password dimenticata?
                  </button>
                </div>
              )}

              {isRegister && inviteNeeded && (
                <div className="space-y-2">
                  <Label htmlFor="inviteCode">Codice di invito</Label>
                  <Input
                    id="inviteCode"
                    autoComplete="off"
                    autoCapitalize="none"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="Il codice che ti è stato dato"
                    className="text-base"
                    data-testid="input-invite"
                  />
                  <p className="text-xs text-muted-foreground">Per ora l'app è aperta solo a chi la sta provando.</p>
                </div>
              )}

              {isRegister && (
                <div className="flex items-start gap-3 pt-1">
                  <Checkbox
                    id="ageOk"
                    checked={ageOk}
                    onCheckedChange={(v) => setAgeOk(v === true)}
                    className="mt-0.5"
                    data-testid="checkbox-age"
                  />
                  <Label htmlFor="ageOk" className="text-sm font-normal leading-snug">
                    Ho almeno 14 anni
                  </Label>
                </div>
              )}

              {isRegister && (
                <div className="flex items-start gap-3 pt-1">
                  <Checkbox
                    id="acceptTerms"
                    checked={acceptTerms}
                    onCheckedChange={(v) => setAcceptTerms(v === true)}
                    className="mt-0.5"
                    data-testid="checkbox-terms"
                  />
                  <Label htmlFor="acceptTerms" className="text-sm font-normal leading-snug">
                    Accetto i{" "}
                    <Link href="/terms" className="underline">Termini e Condizioni</Link> e la{" "}
                    <Link href="/privacy" className="underline">Privacy Policy</Link>, incluso
                    l'invio delle foto a OpenAI per l'analisi dei capi.
                  </Label>
                </div>
              )}

              {error && (
                <p role="alert" className="text-sm font-medium text-destructive" data-testid="text-auth-error">
                  {error}
                </p>
              )}

              <Button type="submit" className="w-full h-11" disabled={loading} data-testid="button-auth-submit">
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isRegister ? "Crea account" : "Accedi"}
              </Button>
            </form>
          </CardContent>
        </Card>
        )}

        {!isForgot && import.meta.env.MODE === "demo" && (
          <div className="rounded-lg border border-dashed p-4 text-center text-sm space-y-2">
            <p className="text-muted-foreground">
              Versione demo: crea un account oppure prova quello già pronto con alcuni capi.
            </p>
            <Button
              variant="outline"
              className="w-full"
              disabled={loading}
              onClick={async () => {
                setError(null);
                setLoading(true);
                try {
                  await login("demo@armadio.app", "demo1234");
                } catch (err: any) {
                  setError(err?.message || "Accesso non riuscito.");
                  setLoading(false);
                }
              }}
              data-testid="button-demo-login"
            >
              Entra con l'account demo
            </Button>
          </div>
        )}

        {!isForgot && (
        <p className="text-center text-sm text-muted-foreground">
          {isRegister ? "Hai già un account? " : "Non hai un account? "}
          <button
            type="button"
            onClick={() => switchMode(isRegister ? "login" : "register")}
            className="font-medium text-foreground underline underline-offset-2"
          >
            {isRegister ? "Accedi" : "Registrati"}
          </button>
        </p>
        )}
        <p className="mt-4 text-center text-xs text-muted-foreground" data-notr>
          <button
            type="button"
            data-testid="button-lang"
            onClick={() => { try { localStorage.setItem("armadio_lang", (window as any).__armLang === "en" ? "it" : "en"); } catch {} location.reload(); }}
            className="underline underline-offset-2"
          >
            {(window as any).__armLang === "en" ? "Italiano" : "English"}
          </button>
        </p>
      </div>
    </div>
  );
}
