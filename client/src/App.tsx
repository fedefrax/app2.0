import { Switch, Route, useLocation } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { Loader2, ArrowLeft } from "lucide-react";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import PrivacyPolicy from "@/pages/PrivacyPolicy";
import PrivacyPolicyEN from "@/pages/PrivacyPolicyEN";
import TermsOfService from "@/pages/TermsOfService";
import TermsOfServiceEN from "@/pages/TermsOfServiceEN";
import AuthPage from "@/pages/AuthPage";
import ResetPasswordPage from "@/pages/ResetPasswordPage";
import VerifyEmailPage from "@/pages/VerifyEmailPage";
import ArmadioApp from "@/armadio/ArmadioApp";
import { useAuth } from "@/lib/auth";

// Pagine leggibili anche senza accesso (servono prima di registrarsi)
const PUBLIC_PATHS = ["/privacy", "/privacy/en", "/privacy/it", "/terms", "/terms/en", "/terms/it", "/reset-password", "/verify-email"];
// Con l'app in inglese, Privacy e Termini si aprono nella loro versione inglese
const EN = (window as any).__armLang === "en";

function PublicPages() {
  return (
    <Switch>
      <Route path="/privacy" component={EN ? PrivacyPolicyEN : PrivacyPolicy} />
      <Route path="/privacy/en" component={PrivacyPolicyEN} />
      <Route path="/privacy/it" component={PrivacyPolicy} />
      <Route path="/terms" component={EN ? TermsOfServiceEN : TermsOfService} />
      <Route path="/terms/it" component={TermsOfService} />
      <Route path="/terms/en" component={TermsOfServiceEN} />
      <Route path="/reset-password" component={ResetPasswordPage} />
      <Route path="/verify-email" component={VerifyEmailPage} />
    </Switch>
  );
}

/** Mostra l'app solo a chi ha fatto l'accesso; agli altri la pagina di accesso. */
function AuthGate() {
  const { user, isLoading } = useAuth();
  const [location, navigate] = useLocation();
  const isPublicPage = PUBLIC_PATHS.includes(location);

  if (isLoading) {
    return (
      <div className="flex h-screen-mobile items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Caricamento" />
      </div>
    );
  }

  if (user && !isPublicPage) return <ArmadioApp user={user} />;

  return (
    <div className="flex flex-col h-screen-mobile bg-background">
      {isPublicPage && (
        <div className="border-b px-4 py-3">
          <button
            onClick={() => (user ? (window.location.href = "/") : navigate("/"))}
            className="flex items-center gap-2 text-sm font-medium"
            data-testid="button-back"
          >
            <ArrowLeft className="h-4 w-4" />
            {user ? "Torna all'app" : "Torna all'accesso"}
          </button>
        </div>
      )}
      <main className="flex-1 overflow-y-auto">{isPublicPage ? <PublicPages /> : <AuthPage />}</main>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthGate />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
