import { useMemo, useRef, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { AlertTriangle, Bot, Copy, Download, FileText, Loader2, Send, Shield, Square, User, Wifi, KeyRound, Server } from "lucide-react";
import { getActiveCorpus } from "../lib/corpus";
import { generateLetterDraft, LETTER_KINDS, downloadText, type LetterKind } from "../lib/letters";
import type { ChatMessage, DelegationEvent, SearchHit, ConsentRequest } from "../lib/types";
import { AgentRuntime, type AiMode } from "../lib/runtime";
import { StatusBadge } from "../components/StatusBadge";

const DEMO_QUESTIONS = [
  "Mon employeur ne m'a pas payé depuis 3 mois. Que puis-je faire ?",
  "Quels documents sont utiles pour contester un licenciement ?",
  "Comment rédiger une lettre de réclamation de salaire impayé ?",
  "J'ai un différend sur mes congés payés, que faire ?",
  "Que se passe-t-il en cas de harcèlement au travail ?",
];

function uid() { return Math.random().toString(36).slice(2, 10); }
function now() { return new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }); }

function loadSettings() {
  try {
    const raw = localStorage.getItem("dpt_settings_v1");
    const base = raw ? JSON.parse(raw) : {};
    return {
      maxDepth: Number(base.maxDepth || 3),
      maxAgentCalls: Number(base.maxAgentCalls || 8),
      maxDurationMs: Number(base.maxDurationMs || 30000),
      maxRetriesPerAgent: Number(base.maxRetriesPerAgent || 2),
    };
  } catch {
    return { maxDepth: 3, maxAgentCalls: 8, maxDurationMs: 30000, maxRetriesPerAgent: 2 };
  }
}

function resolveMode(): AiMode {
  // Mode IA serveur forcé (VITE_USE_PROXY=true dans .env.local)
  const useProxy = String(import.meta.env.VITE_USE_PROXY || "").toLowerCase() === "true";
  if (useProxy) return "server";
  return "demo";
}

function getPeerOrigin(): string {
  const env = (import.meta.env.VITE_PEER_ORIGIN as string | undefined) || "";
  if (env.trim()) return env.trim().replace(/\/$/, "");
  if (typeof window !== "undefined") {
    const o = window.location.origin;
    if (o.includes("5173")) return o.replace("5173", "5174");
    if (o.includes("4173")) return o.replace("4173", "4174");
    return "https://droit-pratique-togo.vercel.app";
  }
  return "";
}

function modeLabel(mode: AiMode): { text: string; className: string; icon: "demo" | "server" } {
  if (mode === "server") return { text: "Mode IA (serveur)", className: "bg-accent/10 text-accent-text border-accent/20", icon: "server" };
  return { text: "Mode démo (sans clé API)", className: "bg-status-ok-bg text-status-ok border-status-ok/20", icon: "demo" };
}

function friendlyAiError(message: string): string {
  const m = (message || "").toLowerCase();
  if (m.includes("quota") || m.includes("429")) {
    return "Quota de requêtes atteint. Réessayez plus tard, ou repassez en mode démo.";
  }
  if (m.includes("non configuré") || m.includes("503")) {
    return "Le service IA serveur n'est pas configuré. Vérifiez les variables d'environnement sur le serveur, ou utilisez le mode démo/BYOK.";
  }
  if (m.includes("trop de temps") || m.includes("504") || m.includes("indisponible")) {
    return "Le fournisseur IA est momentanément indisponible. Réessayez, ou repassez en mode démo.";
  }
  return message;
}

function delegationStatusClass(status: DelegationEvent["status"]) {
  if (status === "ok") return "text-status-ok bg-status-ok-bg";
  if (status === "consent") return "text-brand bg-brand-light";
  if (status === "error") return "text-status-error bg-status-error-bg";
  return "text-ink-muted bg-surface-alt";
}

export function AssistantPage() {
  const [params] = useSearchParams();
  const initial = params.get("q") ?? "";
  const [input, setInput] = useState(initial);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: uid(), role: "assistant", agent: "accueil", content: "Bonjour. Je suis l'agent Accueil de Droit Pratique Togo. Décrivez votre situation en langage simple. Je rechercherai dans le corpus local et je citerai les sources utilisées. Je n'invente pas de règles juridiques.\n\nRappel : ne saisissez pas de données personnelles sensibles (numéro d'identité, coordonnées bancaires, mot de passe).", timestamp: now() },
  ]);
  const [delegations, setDelegations] = useState<DelegationEvent[]>([]);
  const [activeAgent, setActiveAgent] = useState<string>("accueil");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [sources, setSources] = useState<SearchHit[]>([]);
  const [consent, setConsent] = useState<ConsentRequest | null>(null);
  const consentResolver = useRef<((v: boolean) => void) | null>(null);
  const runtimeRef = useRef<AgentRuntime | null>(null);
  const [draftKind, setDraftKind] = useState<LetterKind>("salaire_impaye");
  const [draft, setDraft] = useState<ReturnType<typeof generateLetterDraft> | null>(null);
  const [draftFields, setDraftFields] = useState({ nom: "", adresse: "", destinataire: "", lieuDate: "Lomé, le [date]", faits: "", demande: "" });
  useMemo(() => getActiveCorpus(false), []);

  const currentMode = resolveMode();
  const mode = modeLabel(currentMode);

  function pushDelegation(d: Omit<DelegationEvent, "id" | "at">) { setDelegations((prev) => [...prev, { id: uid(), at: now(), ...d }]); }
  function pushMessage(m: Omit<ChatMessage, "id" | "timestamp">) { setMessages((prev) => [...prev, { id: uid(), timestamp: now(), ...m }]); }

  async function onSend() {
    const q = input.trim();
    if (!q || running) return;
    setInput("");
    pushMessage({ role: "user", content: q });
    setRunning(true); setProgress(10); setSources([]); setActiveAgent("accueil");

    const s = loadSettings();
    const resolvedMode = resolveMode();
    const proxyUrl = (import.meta.env.VITE_PROXY_URL as string | undefined) || "/api/chat";
    const settings = {
      mode: resolvedMode,
      baseUrl: "",
      model: "",
      apiKey: "",
      proxyUrl,
      limits: { maxDepth: s.maxDepth, maxAgentCalls: s.maxAgentCalls, maxDurationMs: s.maxDurationMs, maxRetriesPerAgent: s.maxRetriesPerAgent },
      peerOrigin: getPeerOrigin(),
    };

    const runtime = new AgentRuntime(settings, (ev) => {
      if (ev.agent) setActiveAgent(ev.agent);
      if (ev.type === "delegation") pushDelegation({ from: (ev.agent as any) || "accueil", to: "action", label: ev.label, detail: ev.detail, status: "ok" });
      if (ev.type === "tool_call") { pushDelegation({ from: (ev.agent as any) || "agent-travail", to: "action", label: `Appel : ${ev.label}`, detail: ev.detail, status: "ok" }); setProgress((p) => Math.max(p, 45)); }
      if (ev.type === "tool_result") setProgress((p) => Math.max(p, 65));
      if (ev.type === "source" && ev.data) setSources((prev) => [...prev, ev.data as SearchHit]);
      if (ev.type === "error") pushDelegation({ from: "systeme", to: "accueil", label: ev.label, detail: ev.detail, status: "error" });
      if (ev.type === "consent_result") pushDelegation({ from: "utilisateur", to: "pair", label: ev.label, detail: ev.detail, status: ev.label.includes("refus") ? "error" : "ok" });
      if (ev.type === "agent_start") setProgress((p) => Math.max(p, 25));
      if (ev.type === "done") setProgress(100);
    }, async (info) => {
      setConsent({ peerName: info.peerName, peerOrigin: info.peerOrigin, peerCapabilities: info.peerCapabilities, purpose: info.purpose, dataToSend: info.dataToSend });
      pushDelegation({ from: "accueil", to: "pair", label: "Consentement requis avant appel du site pair", status: "consent" });
      return await new Promise<{ allowed: boolean }>((resolve) => {
        consentResolver.current = (v: boolean) => { resolve({ allowed: v }); };
      });
    });
    runtimeRef.current = runtime;

    try {
      const result = await runtime.run(q);
      pushMessage({ role: "assistant", agent: "accueil", content: result.answer, sources: result.sources.slice(0, 4) });
    } catch (e: any) {
      const msg = friendlyAiError(e?.message || String(e));
      pushMessage({ role: "system", content: `Erreur : ${msg}\n\nLes résultats déjà obtenus sont conservés. Vous pouvez repasser en mode démo dans les Paramètres.` });
      pushDelegation({ from: "systeme", to: "accueil", label: "Arrêt/erreur", detail: msg, status: "error" });
    } finally {
      setRunning(false); setProgress((p) => (p > 0 ? 100 : 0)); setActiveAgent("accueil"); runtimeRef.current = null;
    }
  }

  function stop() { runtimeRef.current?.stop(); setRunning(false); pushMessage({ role: "system", content: "Exécution arrêtée par l'utilisateur. Les résultats déjà obtenus sont conservés." }); }
  function acceptConsent() { setConsent(null); consentResolver.current?.(true); consentResolver.current = null; }
  function refuseConsent() { setConsent(null); consentResolver.current?.(false); consentResolver.current = null; pushMessage({ role: "assistant", agent: "accueil", content: "Aucun contact n'a été effectué avec le site pair." }); }
  function makeDraft() { setDraft(generateLetterDraft({ kind: draftKind, ...draftFields, objet: "" })); }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-accent-text uppercase tracking-wide mb-2">Espace de dialogue</p>
          <h1 className="font-serif text-3xl sm:text-4xl text-ink">Assistant juridique</h1>
          <p className="text-ink-muted mt-2 leading-relaxed">Posez une question. Le réseau d'agents recherche des sources, délègue au spécialiste et affiche les références.</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full border font-medium ${mode.className}`}>
            {mode.icon === "demo" ? <Wifi size={14} aria-hidden="true" /> : mode.icon === "server" ? <Server size={14} aria-hidden="true" /> : <KeyRound size={14} aria-hidden="true" />}
            {mode.text}
          </span>
        </div>
      </div>

      {currentMode !== "demo" && (
        <div className="mb-4 text-xs text-ink-muted bg-surface-alt border border-line rounded-xl px-4 py-3">
          En mode IA, votre question est envoyée au service d'IA configuré pour générer une réponse. Les sources citées proviennent du corpus local. N'envoyez pas de données personnelles sensibles.
        </div>
      )}

      <div className="grid lg:grid-cols-[1fr_360px] gap-6">
        <div className="bg-surface border border-line rounded-2xl flex flex-col min-h-[72vh] shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-3 bg-surface-alt/50">
            <div className="flex items-center gap-2.5 text-sm">
              <div className="w-8 h-8 rounded-lg bg-brand-light text-brand flex items-center justify-center"><Bot size={16} aria-hidden="true" /></div>
              <div>
                <span className="text-ink-muted">Agent actif :</span>{" "}
                <span className="font-semibold text-brand">{activeAgent}</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {running && (
                <button onClick={stop} className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border border-status-error/25 text-status-error hover:bg-status-error-bg font-medium">
                  <Square size={12} aria-hidden="true" /> Arrêter
                </button>
              )}
              <div className="w-28 h-2.5 bg-surface-alt border border-line rounded-full overflow-hidden" aria-label="Progression">
                <div className="h-full bg-brand transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-5 space-y-5" aria-live="polite">
            {messages.map((m) => (
              <div key={m.id} className={`flex gap-3 ${m.role === "user" ? "justify-end" : ""}`}>
                {m.role !== "user" && (
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${m.role === "system" ? "bg-status-warn-bg text-status-warn border border-status-warn/20" : "bg-brand-light text-brand border border-brand/10"}`}>
                    {m.role === "system" ? <AlertTriangle size={16} aria-hidden="true" /> : <Bot size={16} aria-hidden="true" />}
                  </div>
                )}
                <div className={`max-w-[86%] rounded-2xl px-4 py-3.5 text-sm shadow-sm ${m.role === "user" ? "bg-brand text-white rounded-br-md" : m.role === "system" ? "bg-status-warn-bg text-ink border border-status-warn/20" : "bg-surface text-ink border border-line border-l-4 border-l-accent"}`}>
                  {m.agent && m.role === "assistant" && <div className="text-[11px] font-semibold text-accent-text mb-1.5 uppercase tracking-wider">{m.agent}</div>}
                  <div className="whitespace-pre-wrap leading-relaxed">{m.content}</div>
                  {m.sources && m.sources.length > 0 && (
                    <div className="mt-4 border-t border-line pt-3 space-y-2">
                      <div className="text-[11px] font-semibold text-ink-muted uppercase tracking-wide">Sources citées</div>
                      {m.sources.map((s, i) => (
                        <div key={i} className="text-xs text-ink-muted flex flex-wrap items-center gap-2">
                          <span><span className="font-medium text-ink">{s.reference_title}</span> — <span className="font-medium">{s.article_number}</span>{s.article_title ? ` (${s.article_title})` : ""}</span>
                          <StatusBadge status={s.verification_status} />
                        </div>
                      ))}
                    </div>
                  )}
                  <div className={`mt-2 text-[11px] ${m.role === "user" ? "text-white/65" : "text-ink-subtle"}`}>{m.timestamp}</div>
                </div>
                {m.role === "user" && (
                  <div className="w-9 h-9 rounded-xl bg-brand text-white flex items-center justify-center shrink-0 shadow-sm">
                    <User size={16} aria-hidden="true" />
                  </div>
                )}
              </div>
            ))}
            {running && (
              <div className="flex gap-3">
                <div className="w-9 h-9 rounded-xl bg-brand-light text-brand border border-brand/10 flex items-center justify-center shrink-0"><Loader2 size={16} className="animate-spin" aria-hidden="true" /></div>
                <div className="bg-surface border border-line rounded-2xl px-4 py-3.5 text-sm text-ink-muted">Le réseau d'agents travaille.</div>
              </div>
            )}
          </div>

          {consent && (
            <div className="mx-5 mb-4 p-5 rounded-2xl border-2 border-brand/30 bg-brand-light/40">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand text-white flex items-center justify-center shrink-0">
                  <Shield size={20} aria-hidden="true" />
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-ink text-base">Consentement requis — appel d'un site pair</div>
                  <p className="text-sm text-ink-muted mt-1.5 leading-relaxed">Le site principal souhaite contacter un agent publié sur un autre site. Aucune donnée ne sera transmise sans votre accord.</p>
                  <dl className="mt-4 text-sm grid gap-2">
                    <div><dt className="inline font-medium text-ink">Site/agent :</dt> <dd className="inline text-ink-muted">{consent.peerName}</dd></div>
                    <div><dt className="inline font-medium text-ink">Origine :</dt> <dd className="inline text-ink-muted break-all">{consent.peerOrigin}</dd></div>
                    <div><dt className="inline font-medium text-ink">But :</dt> <dd className="inline text-ink-muted">{consent.purpose}</dd></div>
                    <div><dt className="inline font-medium text-ink">Données transmises :</dt> <dd className="inline text-ink-muted">{consent.dataToSend}</dd></div>
                  </dl>
                  <div className="mt-3 text-xs text-ink-muted">Capacités déclarées : {consent.peerCapabilities.join(" · ")}</div>
                  <p className="mt-3 text-xs text-gold-dark bg-gold-light border border-gold/25 rounded-lg px-3 py-2">Votre récit complet et votre clé API ne seront jamais transmis au site pair.</p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button onClick={acceptConsent} className="px-4 py-2.5 rounded-xl bg-brand text-white text-sm font-semibold hover:bg-brand-dark transition-colors">Accepter et contacter</button>
                    <button onClick={refuseConsent} className="px-4 py-2.5 rounded-xl border border-line bg-surface text-sm font-medium text-ink hover:bg-surface-alt transition-colors">Refuser</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="p-5 border-t border-line bg-surface">
            <div className="flex gap-3">
              <label htmlFor="question" className="sr-only">Votre question juridique</label>
              <textarea id="question" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void onSend(); } }} placeholder="Décrivez votre situation ou posez une question." rows={2} className="flex-1 resize-none rounded-xl border border-line px-4 py-3 text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-brand" />
              <button onClick={() => void onSend()} disabled={running || !input.trim()} className="self-end inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brand text-white text-sm font-semibold hover:bg-brand-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors"><Send size={16} aria-hidden="true" /> Envoyer</button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {DEMO_QUESTIONS.map((q) => (<button key={q} onClick={() => setInput(q)} className="text-xs px-3 py-2 rounded-full border border-line text-ink-muted hover:bg-surface-alt hover:text-ink hover:border-brand/25 text-left transition-colors">{q}</button>))}
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="bg-surface border border-line rounded-2xl p-5 shadow-sm">
            <h2 className="font-semibold text-ink">Historique des délégations</h2>
            <p className="text-xs text-ink-muted mt-1 mb-4">Transparence sur les appels entre agents et actions.</p>
            <div className="space-y-2.5 max-h-64 overflow-auto">
              {delegations.length === 0 && <p className="text-sm text-ink-muted">Aucune délégation pour l'instant.</p>}
              {delegations.map((d) => (
                <div key={d.id} className="text-xs border border-line rounded-xl p-3 bg-surface-alt/70">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-ink">{d.from} → {d.to}</span>
                    <span className={`px-2 py-0.5 rounded-full font-medium ${delegationStatusClass(d.status)}`}>{d.status}</span>
                  </div>
                  <div className="text-ink-muted mt-1">{d.label}</div>
                  {d.detail && <div className="text-ink-subtle mt-1 break-words">{d.detail}</div>}
                  <div className="text-[10px] text-ink-subtle mt-1.5">{d.at}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface border border-line rounded-2xl p-5 shadow-sm">
            <h2 className="font-semibold text-ink">Sources utilisées</h2>
            <p className="text-xs text-ink-muted mt-1 mb-4">Extraits retrouvés dans le corpus local.</p>
            <div className="space-y-2.5 max-h-56 overflow-auto">
              {sources.length === 0 && <p className="text-sm text-ink-muted">Aucune source affichée.</p>}
              {sources.map((s, i) => (
                <div key={i} className="text-xs border border-line rounded-xl p-3 bg-surface-alt/40">
                  <div className="font-medium text-ink">{s.reference_title}</div>
                  <div className="text-ink-muted mt-0.5">{s.article_number}{s.article_title ? ` — ${s.article_title}` : ""}</div>
                  <div className="mt-2 flex items-center gap-2 flex-wrap">
                    <StatusBadge status={s.verification_status} />
                    {s.verification_status === "to_verify" && <span className="text-[10px] text-status-warn">Texte extrait, à vérifier</span>}
                  </div>
                </div>
              ))}
            </div>
            <Link to="/references" className="inline-block mt-4 text-xs font-medium text-brand hover:underline">Voir toutes les références →</Link>
          </div>

          <div className="bg-surface border border-line rounded-2xl p-5 shadow-sm">
            <h2 className="font-semibold text-ink flex items-center gap-2"><FileText size={16} className="text-brand" aria-hidden="true" /> Brouillon de lettre</h2>
            <p className="text-xs text-ink-muted mt-1 mb-4">Généré localement. À vérifier avant tout usage.</p>
            <div className="space-y-2.5">
              <select value={draftKind} onChange={(e) => setDraftKind(e.target.value as LetterKind)} className="w-full border border-line rounded-xl px-3 py-2.5 text-sm bg-surface text-ink">{LETTER_KINDS.map((k) => <option key={k.kind} value={k.kind}>{k.label}</option>)}</select>
              <input className="w-full border border-line rounded-xl px-3 py-2.5 text-sm bg-surface" placeholder="Votre nom" value={draftFields.nom} onChange={(e) => setDraftFields({ ...draftFields, nom: e.target.value })} />
              <input className="w-full border border-line rounded-xl px-3 py-2.5 text-sm bg-surface" placeholder="Destinataire (employeur, etc.)" value={draftFields.destinataire} onChange={(e) => setDraftFields({ ...draftFields, destinataire: e.target.value })} />
              <textarea className="w-full border border-line rounded-xl px-3 py-2.5 text-sm bg-surface" rows={2} placeholder="Faits (dates, montants...)" value={draftFields.faits} onChange={(e) => setDraftFields({ ...draftFields, faits: e.target.value })} />
              <textarea className="w-full border border-line rounded-xl px-3 py-2.5 text-sm bg-surface" rows={2} placeholder="Ce que vous demandez" value={draftFields.demande} onChange={(e) => setDraftFields({ ...draftFields, demande: e.target.value })} />
              <button onClick={makeDraft} className="w-full px-3 py-2.5 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent-text transition-colors">Générer le brouillon</button>
            </div>
            {draft && (
              <div className="mt-4">
                <div className="text-xs text-gold-dark bg-gold-light border border-gold/25 rounded-lg p-3 mb-3">Brouillon à vérifier — non validé juridiquement.</div>
                <textarea value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} rows={10} className="w-full border border-line rounded-xl px-3 py-2.5 text-xs font-mono bg-surface" />
                <div className="flex gap-2 mt-3">
                  <button onClick={() => void navigator.clipboard.writeText(draft.body)} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-line rounded-lg hover:bg-surface-alt"><Copy size={13} aria-hidden="true" /> Copier</button>
                  <button onClick={() => downloadText("brouillon-lettre.txt", draft.body)} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-line rounded-lg hover:bg-surface-alt"><Download size={13} aria-hidden="true" /> Télécharger</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
