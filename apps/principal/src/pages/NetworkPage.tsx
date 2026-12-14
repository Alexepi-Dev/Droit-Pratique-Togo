import { useEffect, useState } from "react";
import { Briefcase, CheckCircle2, CircleDashed, ExternalLink, Globe, Network, RefreshCw, Server, Users } from "lucide-react";

interface AgentView { name: string; description: string; tools: string[]; }
interface NetworkToolView { name: string; function?: { description?: string }; tools?: unknown[]; }
interface NetworkFileView { tools?: NetworkToolView[]; }
interface ManifestView {
  brand: string;
  networks: { name: string; front_man: string; description: string; hocon: string }[];
  allowed_peers?: string[];
  peer_policy: { mode: string; note?: string };
}

function getSafePeerUrl(peer: string): string | null {
  try {
    const url = new URL(peer);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function getPeerOrigin(): string {
  const configuredOrigin = (import.meta.env.VITE_PEER_ORIGIN as string | undefined)?.trim();
  if (configuredOrigin) return configuredOrigin.replace(/\/$/, "");
  if (import.meta.env.DEV) {
    const port = window.location.port === "4173" ? "4174" : "5174";
    return `${window.location.protocol}//${window.location.hostname}:${port}`;
  }
  return "https://droit-pratique-togo.vercel.app";
}

export function NetworkPage() {
  const [manifest, setManifest] = useState<ManifestView | null>(null);
  const [agents, setAgents] = useState<AgentView[]>([]);
  const [peerStatus, setPeerStatus] = useState<"unknown" | "ok" | "down">("unknown");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const peerOrigin = getPeerOrigin();
  const allowedPeers = Array.from(new Set(manifest?.allowed_peers ?? [])).map((peer) =>
    peer === window.location.origin ? `${peer}/annuaire` : peer,
  );
  const frontAgentName = manifest?.networks?.[0]?.front_man || "accueil";
  const frontAgent = agents.find((agent) => agent.name === frontAgentName);
  const linkedAgents = agents.filter((agent) => agent.name !== frontAgentName);

  async function load() {
    setError(null);
    setLoading(true);
    try {
      const m: ManifestView = await fetch("/agent-manifest.json").then((r) => { if (!r.ok) throw new Error("manifest"); return r.json(); });
      setManifest(m);
      const netPath = m.networks?.[0]?.hocon?.replace(/^\.\//, "") || "droit_pratique_togo.network.json";
      const net: NetworkFileView = await fetch(`/${netPath}`).then((r) => { if (!r.ok) throw new Error("network"); return r.json(); });
      const av = (net.tools || []).map((t) => ({
        name: t.name,
        description: t.function?.description || "",
        tools: (t.tools || []).map((x) => typeof x === "string" ? x : JSON.stringify(x) ?? String(x)),
      }));
      setAgents(av);
    } catch {
      setError("Impossible de charger le manifeste/réseau local. Vérifiez que les fichiers public/agent-manifest.json et public/droit_pratique_togo.network.json sont présents.");
    } finally {
      setLoading(false);
    }
  }

  async function checkPeer() {
    setPeerStatus("unknown");
    try {
      const r = await fetch(`${peerOrigin}/agent-manifest.json`, { method: "GET" });
      setPeerStatus(r.ok ? "ok" : "down");
    } catch {
      setPeerStatus("down");
    }
  }

  useEffect(() => { void load(); void checkPeer(); }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="max-w-3xl mb-8">
        <p className="text-sm font-semibold text-accent-text uppercase tracking-wide mb-2">Interopérabilité</p>
        <h1 className="font-serif text-3xl sm:text-4xl text-ink">Réseau d'agents</h1>
        <p className="mt-3 text-ink-muted leading-relaxed">Consultez la configuration publiée, les agents disponibles et l'état du site pair. Aucun échange avec le pair n'a lieu sans votre consentement explicite.</p>
      </div>

      {error && <div role="alert" className="mb-5 p-4 rounded-xl bg-status-error-bg border border-status-error/20 text-sm text-status-error">{error}</div>}

      <div className="grid lg:grid-cols-2 gap-6">
        <section aria-labelledby="manifest-title" className="bg-surface border border-line rounded-2xl p-6 shadow-sm">
          <div className="flex items-start justify-between gap-3 mb-5">
            <div>
              <p className="text-xs font-semibold text-accent-text uppercase tracking-wide mb-1">Configuration publiée</p>
              <h2 id="manifest-title" className="font-semibold text-ink text-lg">Site principal</h2>
            </div>
            <button onClick={() => { void load(); void checkPeer(); }} aria-label="Actualiser le manifeste et vérifier le site pair" className="inline-flex items-center gap-1.5 text-xs px-3 py-2 border border-line rounded-lg hover:bg-surface-alt text-ink-muted transition-colors">
              <RefreshCw size={13} aria-hidden="true" /> Actualiser
            </button>
          </div>
          {manifest ? (
            <div className="space-y-4">
              <dl className="grid sm:grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-surface-alt p-3">
                  <dt className="text-xs text-ink-muted">Marque</dt>
                  <dd className="mt-1 font-medium text-ink">{manifest.brand}</dd>
                </div>
                <div className="rounded-xl bg-surface-alt p-3">
                  <dt className="text-xs text-ink-muted">Réseau</dt>
                  <dd className="mt-1 font-medium text-ink">{manifest.networks?.[0]?.name}</dd>
                </div>
                <div className="rounded-xl bg-surface-alt p-3">
                  <dt className="text-xs text-ink-muted">Agent frontal</dt>
                  <dd className="mt-1 font-medium text-ink">{manifest.networks?.[0]?.front_man}</dd>
                </div>
              </dl>
              <div className="rounded-xl border border-accent/20 bg-accent-light/50 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-ink">Politique inter-sites</h3>
                  <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-accent-text">{manifest.peer_policy?.mode}</span>
                </div>
                <p className="mt-2 text-sm text-ink-muted leading-relaxed">{manifest.peer_policy?.note}</p>
              </div>
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-ink">Pairs autorisés</h3>
                  <span className="text-xs text-ink-muted">{allowedPeers.length}</span>
                </div>
                {allowedPeers.length > 0 ? (
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {allowedPeers.map((peer) => {
                      const href = getSafePeerUrl(peer);
                      const label = href && new URL(href).origin === "https://droit-pratique-togo.vercel.app"
                        ? "Annuaire des démarches — Togo"
                        : peer;
                      return (
                        <li key={peer} className="max-w-full">
                          {href ? (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Ouvrir le site pair ${label} (${peer}) dans un nouvel onglet`}
                              className="inline-flex max-w-full items-center gap-2 rounded-lg border border-line bg-surface-alt px-3 py-2 text-xs text-ink-muted break-all transition-colors hover:border-brand hover:bg-brand-light hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                            >
                              <span>{label}</span>
                              <ExternalLink size={13} className="shrink-0" aria-hidden="true" />
                            </a>
                          ) : (
                            <span className="inline-block max-w-full rounded-lg border border-line bg-surface-alt px-3 py-2 text-xs text-ink-muted break-all">{peer}</span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ) : <p className="mt-2 text-sm text-ink-muted">Aucun pair autorisé n'est configuré.</p>}
              </div>
            </div>
          ) : <p role="status" className="text-sm text-ink-muted">Chargement du manifeste…</p>}
        </section>

        <section aria-labelledby="peer-title" className="bg-surface border border-line rounded-2xl p-6 shadow-sm">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <p className="text-xs font-semibold text-accent-text uppercase tracking-wide mb-1">Site pair</p>
              <h2 id="peer-title" className="font-semibold text-ink text-lg">Annuaire des démarches</h2>
            </div>
            <div role="status" aria-live="polite">
              {peerStatus === "ok" && <span className="inline-flex items-center gap-1.5 rounded-full bg-status-ok-bg px-2.5 py-1 text-xs font-semibold text-status-ok"><CheckCircle2 size={14} aria-hidden="true" /> Accessible</span>}
              {peerStatus === "down" && <span className="inline-flex items-center gap-1.5 rounded-full bg-status-warn-bg px-2.5 py-1 text-xs font-semibold text-status-warn"><CircleDashed size={14} aria-hidden="true" /> Indisponible</span>}
              {peerStatus === "unknown" && <span className="text-xs text-ink-muted">Vérification…</span>}
            </div>
          </div>
          <p className="text-sm text-ink-muted leading-relaxed">Un site indépendant qui publie son propre réseau d'agents. Il n'est sollicité qu'après votre consentement explicite.</p>
          <dl className="mt-4 grid gap-3 text-sm">
            <div className="rounded-xl bg-surface-alt p-3">
              <dt className="text-xs text-ink-muted">Adresse publique du site pair</dt>
              <dd className="mt-1"><code className="text-xs text-ink break-all">{peerOrigin}</code></dd>
            </div>
          </dl>
          <div className="mt-4 rounded-xl border border-line bg-surface-alt p-4">
            <h3 className="text-sm font-semibold text-ink">Données et consentement</h3>
            <p className="mt-1 text-sm text-ink-muted leading-relaxed">En cas d'accord, seule la question minimale nécessaire est transmise. Le récit complet, les clés API et le contexte privé ne sont pas envoyés.</p>
          </div>
        </section>
      </div>

      <section aria-labelledby="agents-title" className="mt-6 bg-surface border border-line rounded-2xl p-6 shadow-sm">
        <div className="mb-5">
          <h2 id="agents-title" className="font-semibold text-ink text-lg">Agents déclarés</h2>
          <p className="mt-1 text-sm text-ink-muted">L’agent d’accueil oriente vers les spécialistes locaux et, avec votre accord, vers le site pair Annuaire des démarches.</p>
        </div>
        {loading ? <p role="status" className="text-sm text-ink-muted">Chargement des agents…</p> : error ? (
          <p className="text-sm text-ink-muted">Les agents n'ont pas pu être chargés.</p>
        ) : agents.length === 0 ? (
          <p className="text-sm text-ink-muted">Aucun agent à afficher pour le moment.</p>
        ) : frontAgent ? (
          <div className="relative">
            <article className="max-w-2xl mx-auto rounded-2xl border border-sky-500/35 bg-brand-dark p-5 sm:p-6 text-white shadow-lg">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-600 text-white">
                  <Network size={20} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-semibold">{frontAgent.name}</h3>
                  <p className="text-xs text-sky-200">Agent d’accueil · actif</p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-white/85">
                Point d’entrée du réseau : comprend la demande et oriente l’utilisateur vers le bon interlocuteur.
              </p>
              <div className="mt-4 border-t border-sky-400/50 pt-3">
                <h4 className="text-sm font-bold text-sky-200">Fonction</h4>
                <p className="mt-1 text-sm text-white/85">Distribuer les demandes entre les spécialistes locaux et, avec consentement, le site pair.</p>
              </div>
              <div className="mt-4 border-t border-sky-400/50 pt-3">
                <h4 className="text-sm font-bold text-sky-200">Relations</h4>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-lg border border-sky-300/30 bg-sky-500/15 px-2.5 py-1.5">Droit du travail → Agent-Travail</span>
                  <span className="rounded-lg border border-amber-300/30 bg-amber-400/10 px-2.5 py-1.5 text-amber-100">Famille → Agent-Famille prévu, non activé</span>
                  <span className="rounded-lg border border-sky-300/30 bg-sky-500/15 px-2.5 py-1.5">Démarches → Annuaire, avec accord</span>
                </div>
              </div>
            </article>

            {linkedAgents.length > 0 && (
              <>
                <svg className="mx-auto hidden h-14 w-full text-sky-500/70 xl:block" viewBox="0 0 1000 56" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M500 0 V20 H166 V56 M500 20 V56 M500 20 H833 V56" fill="none" stroke="currentColor" strokeWidth="3" />
                </svg>
                <div className="mx-auto h-8 w-px bg-sky-500/70 xl:hidden" aria-hidden="true" />
                <div className="grid gap-5 xl:grid-cols-3">
                  {linkedAgents.map((agent) => {
                    const isWorkAgent = agent.name === "agent-travail";
                    const isFamilyAgent = agent.name.includes("famille");
                    const AgentIcon = isWorkAgent ? Briefcase : isFamilyAgent ? Users : Server;

                    return (
                      <article key={agent.name} className="rounded-2xl border border-sky-500/35 bg-brand-dark p-5 text-white shadow-lg">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white">
                            <AgentIcon size={18} aria-hidden="true" />
                          </div>
                          <div>
                            <h3 className="font-semibold">{isWorkAgent ? "Agent-Travail" : isFamilyAgent ? "Agent-Famille" : agent.name}</h3>
                            <p className={`text-xs ${isFamilyAgent ? "text-amber-200" : "text-sky-200"}`}>
                              {isFamilyAgent ? "Prévu · non opérationnel" : "Spécialiste actif"}
                            </p>
                          </div>
                        </div>
                        <p className="mt-4 text-sm leading-relaxed text-white/85">{agent.description}</p>
                        <div className="mt-4 border-t border-sky-400/50 pt-3">
                          <h4 className="text-sm font-bold text-sky-200">{isFamilyAgent ? "Disponibilité" : "Fonction"}</h4>
                          <p className="mt-1 text-sm text-white/85">
                            {isWorkAgent
                              ? "Recherche les textes du corpus juridique local. En mode IA serveur, peut aussi préparer un brouillon de lettre à vérifier."
                              : isFamilyAgent
                                ? "Ce domaine n’est pas encore activé; l’agent ne fournit pas de réponse juridique familiale."
                                : agent.tools.length > 0
                                  ? agent.tools.join(", ")
                                  : "Aucune délégation spécifique n’est déclarée."}
                          </p>
                        </div>
                      </article>
                    );
                  })}
                  <article className="rounded-2xl border border-sky-500/35 bg-brand-dark p-5 text-white shadow-lg">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white">
                          <Globe size={18} aria-hidden="true" />
                        </div>
                        <div>
                          <h3 className="font-semibold">Annuaire</h3>
                          <p className="text-xs text-sky-200">Agent pair · Annuaire des démarches</p>
                        </div>
                      </div>
                      <span className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold ${peerStatus === "ok" ? "bg-emerald-400/15 text-emerald-200" : peerStatus === "down" ? "bg-amber-300/15 text-amber-200" : "bg-white/10 text-white/75"}`}>
                        {peerStatus === "ok" ? "Accessible" : peerStatus === "down" ? "Indisponible" : "Vérification…"}
                      </span>
                    </div>
                    <p className="mt-4 text-sm leading-relaxed text-white/85">
                      Site indépendant d’orientation générale sur les démarches administratives au Togo.
                    </p>
                    <div className="mt-4 border-t border-sky-400/50 pt-3">
                      <h4 className="text-sm font-bold text-sky-200">Fonction</h4>
                      <p className="mt-1 text-sm text-white/85">
                        Indiquer des étapes générales, des documents potentiellement utiles et des institutions à confirmer.
                      </p>
                    </div>
                    <div className="mt-4 border-t border-sky-400/50 pt-3">
                      <h4 className="text-sm font-bold text-sky-200">Confidentialité</h4>
                      <p className="mt-1 text-sm text-white/85">
                        Consultation uniquement après votre accord explicite; seule la question nécessaire est transmise.
                      </p>
                    </div>
                  </article>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {agents.map((agent) => (
              <article key={agent.name} className="rounded-2xl border border-sky-500/35 bg-brand-dark p-5 text-white shadow-lg">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white">
                    <Server size={18} aria-hidden="true" />
                  </div>
                  <h3 className="font-semibold">{agent.name}</h3>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-white/85">{agent.description}</p>
                {agent.tools.length > 0 && (
                  <ul className="mt-4 space-y-2 border-t border-sky-400/50 pt-3">
                    {agent.tools.map((tool) => <li key={tool} className="flex items-center gap-2 text-xs text-sky-100"><Globe size={12} aria-hidden="true" />{tool}</li>)}
                  </ul>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
