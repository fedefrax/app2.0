import { useQuery } from "@tanstack/react-query";
import { queryClient } from "./queryClient";

/**
 * Identificativo usato negli indirizzi delle API (/api/profiles/me, ...).
 * Il server ignora questo valore e usa sempre l'utente della sessione.
 */
export const CURRENT_USER_ID = "me";

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  completedOnboarding: boolean;
  /** Account aperto con Apple o Google, senza password */
  social?: boolean;
  /** Email confermata con il link */
  emailVerified?: boolean;
}

export const AUTH_QUERY_KEY = ["/api/auth/me"];

// L'ultimo utente collegato resta nel telefono: senza rete l'app si apre lo stesso con i dati salvati
const USER_KEY = "armadio_user";
const cachedUser = (): AuthUser | null => { try { return JSON.parse(localStorage.getItem(USER_KEY) || "null"); } catch { return null; } };
async function fetchMe(): Promise<AuthUser | null> {
  let res: Response;
  try { res = await fetch("/api/auth/me", { credentials: "include" }); }
  catch (e) { const u = cachedUser(); if (u) return u; throw e; } // senza connessione
  if (res.status === 401) { try { localStorage.removeItem(USER_KEY); } catch {} return null; }
  if (!res.ok) { const u = cachedUser(); if (u && res.status >= 500) return u; throw new Error(`${res.status}: ${await res.text()}`); }
  const user = (await res.json()).user;
  try { localStorage.setItem(USER_KEY, JSON.stringify(user)); } catch {}
  return user;
}

export function useAuth() {
  const { data, isLoading } = useQuery({ queryKey: AUTH_QUERY_KEY, queryFn: fetchMe });
  return { user: data ?? null, isLoading };
}

async function postJson(url: string, body?: unknown, method = "POST") {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
    credentials: "include",
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err: Error & { needTerms?: boolean } = new Error(data.error || "Qualcosa è andato storto. Riprova.");
    if (data.needTerms) err.needTerms = true;
    throw err;
  }
  return res.status === 204 ? null : res.json();
}

/** Dopo accesso/uscita: svuota i dati in cache dell'utente precedente. */
function resetSession(user: AuthUser | null) {
  // Toglie i dati dell'utente precedente ma non la query dell'accesso,
  // così la schermata si aggiorna subito.
  queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== AUTH_QUERY_KEY[0] });
  queryClient.setQueryData(AUTH_QUERY_KEY, user);
}

/** Accesso con Apple o Google: il server controlla il token del fornitore. */
export async function socialLogin(body: { provider: "google" | "apple"; idToken: string; name?: string; acceptTerms?: boolean; ageOk?: boolean; inviteCode?: string }) {
  const { user } = await postJson("/api/auth/social", body);
  resetSession(user);
  return user as AuthUser;
}

export async function login(email: string, password: string) {
  const { user } = await postJson("/api/auth/login", { email, password });
  resetSession(user);
  return user as AuthUser;
}

export async function register(data: {
  email: string;
  password: string;
  displayName: string;
  acceptTerms: boolean;
  ageOk: boolean;
  inviteCode?: string;
}) {
  const { user } = await postJson("/api/auth/register", data);
  resetSession(user);
  return user as AuthUser;
}

export async function logout() {
  await postJson("/api/auth/logout");
  resetSession(null);
}

export async function deleteAccount(password: string) {
  await postJson("/api/auth/account", { password }, "DELETE");
  resetSession(null);
}

/** Invalida tutte le query del profilo, qualunque sia la forma della chiave. */
export function invalidateProfile() {
  return queryClient.invalidateQueries({
    predicate: (q) => String(q.queryKey[0]).startsWith("/api/profiles"),
  });
}

/** Chiede il link per reimpostare la password. Nella demo restituisce anche il token. */
export async function forgotPassword(email: string): Promise<{ message: string; demoToken?: string }> {
  return postJson("/api/auth/forgot-password", { email });
}

export async function resetPassword(token: string, password: string) {
  const { user } = await postJson("/api/auth/reset-password", { token, password });
  resetSession(user);
  return user as AuthUser;
}

// Nella demo non ci sono email: il token passa direttamente alla pagina di reimpostazione.
let demoResetToken: string | null = null;
export function setDemoResetToken(token: string | null) {
  demoResetToken = token;
}

/** Token dal link dell'email (?token=...) oppure, nella demo, quello appena generato. */
export function getResetToken(): string | null {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("token");
    if (fromUrl) return fromUrl;
  } catch {}
  return demoResetToken;
}

export async function changePassword(currentPassword: string, newPassword: string) {
  const { user } = await postJson("/api/auth/change-password", { currentPassword, newPassword });
  queryClient.setQueryData(AUTH_QUERY_KEY, user);
  return user as AuthUser;
}

export async function changeEmail(password: string, newEmail: string) {
  const { user } = await postJson("/api/auth/change-email", { password, newEmail });
  queryClient.setQueryData(AUTH_QUERY_KEY, user);
  return user as AuthUser;
}

export async function updateDisplayName(displayName: string) {
  await postJson(`/api/profiles/${CURRENT_USER_ID}`, { displayName }, "PUT");
  await invalidateProfile();
  await queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
}
