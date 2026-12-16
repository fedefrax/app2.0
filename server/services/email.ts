/**
 * Invio email tramite Resend (https://resend.com, piano gratuito per pochi invii).
 *
 * Variabili d'ambiente:
 *  - RESEND_API_KEY  chiave di Resend
 *  - EMAIL_FROM      mittente, es. "Armadio <noreply@tuodominio.it>"
 *
 * Se non sono impostate, l'email non parte: in sviluppo il contenuto (con il link)
 * viene scritto nel log del server, così si può provare il flusso lo stesso.
 */

interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail(message: EmailMessage): Promise<void> {
  if (!isEmailConfigured()) {
    if (process.env.NODE_ENV === "production") {
      console.error(
        "[Email] RESEND_API_KEY o EMAIL_FROM non impostate: email NON inviata a",
        message.to,
      );
    } else {
      console.log(
        `\n[Email] (sviluppo, non inviata) A: ${message.to}\nOggetto: ${message.subject}\n${message.text}\n`,
      );
    }
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Invio email non riuscito (${res.status}): ${detail.slice(0, 200)}`);
  }
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function passwordResetEmail(to: string, name: string, link: string): EmailMessage {
  const safeName = escapeHtml(name);
  return {
    to,
    subject: "Reimposta la password di Armadio",
    text:
      `Ciao ${name},\n\n` +
      `abbiamo ricevuto una richiesta per reimpostare la password del tuo account.\n` +
      `Apri questo link entro 1 ora per sceglierne una nuova:\n\n${link}\n\n` +
      `Se non sei stato tu, ignora questa email: la tua password resta invariata.\n`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111">
        <h1 style="font-size:20px;margin:0 0 16px">Armadio</h1>
        <p>Ciao ${safeName},</p>
        <p>abbiamo ricevuto una richiesta per reimpostare la password del tuo account.
           Il link vale <strong>1 ora</strong>.</p>
        <p style="margin:28px 0">
          <a href="${escapeHtml(link)}"
             style="background:#111;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block">
            Scegli una nuova password
          </a>
        </p>
        <p style="font-size:13px;color:#555">Se il pulsante non funziona, copia questo indirizzo nel browser:<br>
          <span style="word-break:break-all">${escapeHtml(link)}</span></p>
        <p style="font-size:13px;color:#555">Se non sei stato tu, ignora questa email: la tua password resta invariata.</p>
      </div>`,
  };
}
