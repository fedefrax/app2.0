import { useState } from "react";
import { useLocation } from "wouter";
import { Shirt, Loader2, Eye, EyeOff } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getResetToken, resetPassword, setDemoResetToken } from "@/lib/auth";

export default function ResetPasswordPage() {
  const [, navigate] = useLocation();
  const [token] = useState(getResetToken);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError("La password deve avere almeno 8 caratteri.");
    if (password !== confirm) return setError("Le due password non coincidono.");

    setLoading(true);
    try {
      await resetPassword(token!, password);
      setDemoResetToken(null);
      // Toglie il token dall'indirizzo e porta alla Home (ora sei collegato)
      try {
        window.history.replaceState(null, "", "/");
      } catch {}
      navigate("/");
    } catch (err: any) {
      setError(err?.message || "Qualcosa è andato storto. Riprova.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-full flex flex-col items-center justify-center px-5 py-10 bg-background">
      <div className="w-full max-w-sm space-y-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
            <Shirt className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Nuova password</h1>
            <p className="text-sm text-muted-foreground mt-1">Scegli una nuova password per il tuo account</p>
          </div>
        </div>

        <Card>
          <CardContent className="pt-6">
            {!token ? (
              <div className="space-y-4 text-sm">
                <p>Il link non è completo o non è valido. Richiedi un nuovo link dalla pagina di accesso.</p>
                <Button className="w-full" onClick={() => navigate("/")}>
                  Vai all'accesso
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="space-y-2">
                  <Label htmlFor="new-password">Nuova password</Label>
                  <div className="relative">
                    <Input
                      id="new-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Almeno 8 caratteri"
                      className="text-base pr-11"
                      data-testid="input-new-password"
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
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Ripeti la password</Label>
                  <Input
                    id="confirm-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    className="text-base"
                    data-testid="input-confirm-password"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-sm font-medium text-destructive" data-testid="text-reset-error">
                    {error}
                  </p>
                )}

                <Button type="submit" className="w-full h-11" disabled={loading} data-testid="button-reset-submit">
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Salva la nuova password
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
