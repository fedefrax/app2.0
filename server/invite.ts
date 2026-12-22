// Codice di invito per la fase di prova: se SIGNUP_CODE è impostata, per creare un account
// (con email o con Apple/Google) bisogna scrivere uno dei codici. Più codici separati da virgola.
// Chi ha già un account entra normalmente. Per aprire a tutti basta togliere SIGNUP_CODE.
const norm = (s: unknown) => String(s ?? "").trim().toLowerCase();
const codes = () => norm(process.env.SIGNUP_CODE).split(",").map((c) => c.trim()).filter(Boolean);

export const inviteRequired = () => codes().length > 0;
export const inviteOk = (code: unknown) => !inviteRequired() || codes().includes(norm(code));
export const INVITE_ERROR = "Codice di invito non valido.";
