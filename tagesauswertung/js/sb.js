// Anmeldung und Datenbank – gleiche Anmeldung wie Process Management (fk_auth)
export const SB = "https://ewcpsostumhcmhxbjffr.supabase.co";
const KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV3Y3Bzb3N0dW1oY21oeGJqZmZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM3OTMwNjksImV4cCI6MjEwOTM2OTA2OX0.ycr3OQrolT63E0w0IryZRBEHxQdg8Hag550cZFPGy5c";
const AUTH_DOMAIN = "bischof-klein.com";
const toEmail = u => { u = String(u || "").trim(); return u.includes("@") ? u : u.toLowerCase() + "@" + AUTH_DOMAIN; };

let TOK = null;
const loadTok = () => { try { return JSON.parse(localStorage.getItem("fk_auth") || "null"); } catch (e) { return null; } };
const saveTok = t => { try { if (t) localStorage.setItem("fk_auth", JSON.stringify(t)); else localStorage.removeItem("fk_auth"); } catch (e) {} };

async function authReq(body, grant) {
  const r = await fetch(SB + "/auth/v1/token?grant_type=" + grant, {method: "POST", headers: {apikey: KEY, "Content-Type": "application/json"}, body: JSON.stringify(body)});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error_description || j.msg || j.message || "Anmeldung fehlgeschlagen"); e.status = r.status; throw e; }
  return {access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000, user: (j.user && j.user.email) || ""};
}
let refreshing = null;
export async function ensureTok() {
  if (!TOK) TOK = loadTok();
  if (!TOK) return false;
  if (Date.now() < TOK.exp - 60000) return true;
  if (!refreshing) refreshing = authReq({refresh_token: TOK.refresh}, "refresh_token")
    .then(t => { t.user = t.user || TOK.user; TOK = t; saveTok(t); return true; })
    .catch(() => { TOK = null; saveTok(null); return false; })
    .finally(() => { refreshing = null; });
  return refreshing;
}
export async function login(user, pw) { TOK = await authReq({email: toEmail(user), password: pw}, "password"); saveTok(TOK); }
export async function logout() {
  try { if (TOK) await fetch(SB + "/auth/v1/logout", {method: "POST", headers: {apikey: KEY, Authorization: "Bearer " + TOK.access}}); } catch (e) {}
  TOK = null; saveTok(null);
}
export class AuthError extends Error {}

export async function api(path, o = {}) {
  if (!(await ensureTok())) throw new AuthError("Bitte anmelden.");
  const r = await fetch(SB + path, {method: o.m || "GET", body: o.b ? JSON.stringify(o.b) : undefined,
    headers: {apikey: KEY, Authorization: "Bearer " + TOK.access, "Content-Type": "application/json", ...(o.h || {})}});
  if (r.status === 401) { TOK = null; saveTok(null); throw new AuthError("Sitzung abgelaufen – bitte neu anmelden."); }
  if (!r.ok) { let m = ""; try { m = (await r.json()).message; } catch (e) {} throw new Error(m || "HTTP " + r.status); }
  const t = await r.text(); return t ? JSON.parse(t) : null;
}

// Alle Zeilen holen (die Datenbank liefert höchstens 1000 auf einmal)
export async function all(path) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const part = await api(path, {h: {Range: `${from}-${from + 999}`, "Range-Unit": "items"}});
    out.push(...part);
    if (part.length < 1000) return out;
  }
}
