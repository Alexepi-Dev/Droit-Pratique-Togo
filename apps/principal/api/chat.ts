/**
 * Proxy serveur pour les appels LLM (compatible OpenAI).
 * - La clé API est lue UNIQUEMENT depuis les variables d'environnement serveur.
 * - Le navigateur appelle /api/chat sans jamais voir la clé.
 * - Le modèle est imposé côté serveur.
 */

export type ChatRole = "system" | "user" | "assistant" | "tool";

export interface ChatMessage {
  role: ChatRole;
  content: string;
  name?: string;
  tool_call_id?: string;
  tool_calls?: unknown[];
}

export interface ChatRequestBody {
  messages?: ChatMessage[];
  tools?: unknown[];
  tool_choice?: unknown;
  temperature?: number;
  max_tokens?: number;
  // "model" est accepté mais IGNORÉ : le serveur impose son modèle.
  model?: string;
}

interface VercelRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  socket?: { remoteAddress?: string };
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  setHeader: (name: string, value: string) => VercelResponse;
  json: (body: unknown) => void;
  end: (body?: string) => void;
}

const DEFAULT_BASE_URL = "https://api.groq.com/openai/v1";
const DEFAULT_MODEL = "allam-2-7b";
const MAX_MESSAGES = 40;
const MAX_TOTAL_CHARS = 60_000;
const MAX_MESSAGE_CHARS = 12_000;
const MAX_TOOLS = 12;
const MAX_TOOL_CHARS = 20_000;
const MAX_TOKENS_CAP = 1024;
const TEMPERATURE_CAP = 0.4;
const PROVIDER_TIMEOUT_MS = 25_000;

// Limitation en mémoire (best-effort). En environnement serverless, chaque instance
// a sa propre mémoire : cette limite ne remplace pas un quota global.
// Pour un quota strict partagé : Upstash Redis (@upstash/ratelimit) ou Vercel KV.
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 20;
type RateEntry = { count: number; resetAt: number };
const rateStore = new Map<string, RateEntry>();

function getHeader(req: VercelRequest, name: string): string {
  const v = req.headers[name.toLowerCase()];
  if (Array.isArray(v)) return v[0] ?? "";
  return v ?? "";
}

function getAllowedOrigins(): string[] {
  const raw = process.env.ALLOWED_ORIGINS ?? "";
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function originAllowed(origin: string, allowed: string[]): boolean {
  if (!origin) return false;
  return allowed.includes(origin);
}

function applyCors(req: VercelRequest, res: VercelResponse): { origin: string; allowed: boolean } {
  const origin = getHeader(req, "origin");
  const allowedList = getAllowedOrigins();
  const allowed = originAllowed(origin, allowedList);
  // Réponse CORS restrictive : on ne reflète l'origine que si elle est autorisée.
  if (allowed) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Max-Age", "600");
  return { origin, allowed };
}

function getClientIp(req: VercelRequest): string {
  const forwarded = getHeader(req, "x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim() || "unknown";
  const realIp = getHeader(req, "x-real-ip");
  if (realIp) return realIp.trim();
  return req.socket?.remoteAddress ?? "unknown";
}

function checkRateLimit(ip: string): { ok: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = rateStore.get(ip);
  if (!entry || now > entry.resetAt) {
    rateStore.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    // nettoyage opportuniste (évite une croissance infinie en mémoire)
    if (rateStore.size > 500) {
      for (const [k, v] of rateStore) {
        if (now > v.resetAt) rateStore.delete(k);
      }
    }
    return { ok: true, retryAfterSec: 0 };
  }
  entry.count += 1;
  if (entry.count > RATE_MAX) {
    const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    return { ok: false, retryAfterSec };
  }
  return { ok: true, retryAfterSec: 0 };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

const ALLOWED_ROLES = new Set<ChatRole>(["system", "user", "assistant", "tool"]);

function validateBody(body: unknown): { ok: true; messages: ChatMessage[]; tools?: unknown[]; tool_choice?: unknown } | { ok: false; status: number; error: string } {
  if (!isObject(body)) return { ok: false, status: 400, error: "Corps de requête JSON invalide." };
  const messagesRaw = body.messages;
  if (!Array.isArray(messagesRaw) || messagesRaw.length < 1) {
    return { ok: false, status: 400, error: "Le champ 'messages' doit être un tableau non vide." };
  }
  if (messagesRaw.length > MAX_MESSAGES) {
    return { ok: false, status: 400, error: `Trop de messages (maximum ${MAX_MESSAGES}).` };
  }

  let totalChars = 0;
  const messages: ChatMessage[] = [];
  for (const item of messagesRaw) {
    if (!isObject(item)) return { ok: false, status: 400, error: "Format de message invalide." };
    const role = safeString(item.role);
    if (!ALLOWED_ROLES.has(role as ChatRole)) {
      return { ok: false, status: 400, error: "Rôle de message invalide." };
    }
    const content = typeof item.content === "string" ? item.content : (item.content == null ? "" : JSON.stringify(item.content));
    if (content.length > MAX_MESSAGE_CHARS) {
      return { ok: false, status: 413, error: "Un message dépasse la taille autorisée." };
    }
    totalChars += content.length;
    if (totalChars > MAX_TOTAL_CHARS) {
      return { ok: false, status: 413, error: "La requête est trop volumineuse." };
    }
    const msg: ChatMessage = { role: role as ChatRole, content };
    if (typeof item.name === "string") msg.name = item.name.slice(0, 100);
    if (typeof item.tool_call_id === "string") msg.tool_call_id = item.tool_call_id.slice(0, 200);
    if (Array.isArray(item.tool_calls)) msg.tool_calls = item.tool_calls;
    messages.push(msg);
  }

  let tools: unknown[] | undefined;
  if (body.tools !== undefined) {
    if (!Array.isArray(body.tools)) return { ok: false, status: 400, error: "Le champ 'tools' doit être un tableau." };
    if (body.tools.length > MAX_TOOLS) return { ok: false, status: 400, error: `Trop d'outils (maximum ${MAX_TOOLS}).` };
    const toolsStr = JSON.stringify(body.tools);
    if (toolsStr.length > MAX_TOOL_CHARS) return { ok: false, status: 413, error: "La définition des outils est trop volumineuse." };
    tools = body.tools;
  }

  const tool_choice = body.tool_choice;
  return { ok: true, messages, tools, tool_choice };
}

async function readJsonBody(req: VercelRequest): Promise<unknown> {
  // Vercel peut déjà parser le body.
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") {
    try { return JSON.parse(req.body); } catch { return null; }
  }
  return null;
}

function publicError(status: number, message: string) {
  return { error: { message, status } };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const cors = applyCors(req, res);

  if (req.method === "OPTIONS") {
    // Prévol CORS : on répond 204 même si origine non autorisée (pas de fuite d'info),
    // mais sans en-têtes Allow-Origin autorisants.
    res.status(204).end();
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json(publicError(405, "Méthode non autorisée. Utilisez POST."));
    return;
  }

  // Refus strict des origines non autorisées.
  const allowedList = getAllowedOrigins();
  if (allowedList.length === 0) {
    // Sécurité par défaut : si ALLOWED_ORIGINS n'est pas configuré, on refuse.
    res.status(503).json(publicError(503, "Service IA non configuré (ALLOWED_ORIGINS manquant)."));
    return;
  }
  if (!cors.origin || !cors.allowed) {
    res.status(403).json(publicError(403, "Origine non autorisée."));
    return;
  }

  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) {
    res.status(503).json(publicError(503, "Service IA non configuré (clé serveur absente)."));
    return;
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(ip);
  if (!rl.ok) {
    res.setHeader("Retry-After", String(rl.retryAfterSec));
    res.status(429).json(publicError(429, "Quota de requêtes atteint. Réessayez plus tard."));
    return;
  }

  const body = await readJsonBody(req);
  const validated = validateBody(body);
  if (!validated.ok) {
    res.status(validated.status).json(publicError(validated.status, validated.error));
    return;
  }

  const baseUrl = (process.env.LLM_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, "");
  const model = process.env.LLM_MODEL || DEFAULT_MODEL;
  const url = `${baseUrl}/chat/completions`;

  // Le serveur impose le modèle, le plafond de tokens et la température.
  const payload: Record<string, unknown> = {
    model,
    messages: validated.messages,
    temperature: Math.min(TEMPERATURE_CAP, 0.2),
    max_tokens: MAX_TOKENS_CAP,
  };
  if (validated.tools && validated.tools.length > 0) {
    payload.tools = validated.tools;
    payload.tool_choice = validated.tool_choice ?? "auto";
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
  try {
    const upstream = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // La clé n'est ajoutée QUE côté serveur.
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const text = await upstream.text();
    let data: unknown = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = null; }

    if (!upstream.ok) {
      // Ne jamais renvoyer le détail brut du fournisseur (peut contenir des infos sensibles).
      const status = upstream.status === 429 ? 429 : upstream.status >= 500 ? 502 : 400;
      const message =
        upstream.status === 401 || upstream.status === 403
          ? "Le service IA a refusé l'authentification (configuration serveur)."
          : upstream.status === 429
            ? "Le fournisseur IA a atteint sa limite. Réessayez plus tard."
            : upstream.status >= 500
              ? "Le fournisseur IA est momentanément indisponible."
              : "La requête IA a été refusée.";
      // Log minimal côté serveur (sans corps, sans clé).
      console.error(`[api/chat] upstream_error status=${upstream.status} mapped=${status}`);
      res.status(status).json(publicError(status, message));
      return;
    }

    // Retourner uniquement la réponse JSON du fournisseur (contenu), sans en-têtes sensibles.
    res.status(200).json(data ?? {});
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    console.error(`[api/chat] provider_failure abort=${isAbort}`);
    res.status(isAbort ? 504 : 502).json(
      publicError(isAbort ? 504 : 502, isAbort ? "Le fournisseur IA a mis trop de temps à répondre." : "Impossible de joindre le fournisseur IA."),
    );
  } finally {
    clearTimeout(timeout);
  }
}
