import { AlertTriangle, BookMarked, Calendar, ShieldCheck, Search, ChevronDown, ChevronRight, FileText } from "lucide-react";
import { useMemo, useState } from "react";
import { getAllCorpora, corpusStats } from "../lib/corpus";
import type { VerificationStatus } from "../lib/types";
import { StatusBadge } from "../components/StatusBadge";

const statusLabel: Record<VerificationStatus, string> = {
  verified: "Vérifié",
  to_verify: "À vérifier",
  demo: "Démo fictif",
};

const statusFilterOptions: { value: "all" | VerificationStatus; label: string }[] = [
  { value: "all", label: "Tous les statuts" },
  { value: "verified", label: "Vérifiés" },
  { value: "to_verify", label: "À vérifier" },
  { value: "demo", label: "Démo fictif" },
];

export function ReferencesPage() {
  const corpora = useMemo(() => getAllCorpora(), []);
  const [showDemo, setShowDemo] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | VerificationStatus>("all");
  const [openRefs, setOpenRefs] = useState<Record<string, boolean>>({});

  const q = query.trim().toLowerCase();

  const filtered = corpora
    .filter((c) => showDemo || c.jurisdiction !== "Démo")
    .map((corpus) => {
      const references = corpus.references.filter((ref) => {
        if (statusFilter !== "all" && ref.verification_status !== statusFilter) return false;
        if (!q) return true;
        const hay = `${ref.id} ${ref.title} ${ref.source} ${ref.source_note ?? ""} ${ref.articles.map((a) => `${a.number} ${a.title ?? ""} ${a.text} ${(a.keywords ?? []).join(" ")}`).join(" ")}`.toLowerCase();
        return hay.includes(q);
      });
      return { corpus, references };
    })
    .filter((g) => g.references.length > 0 || !q);

  const toggleRef = (id: string) => setOpenRefs((prev) => ({ ...prev, [id]: !prev[id] }));
  const expandAll = () => {
    const next: Record<string, boolean> = {};
    for (const g of filtered) for (const r of g.references) next[r.id] = true;
    setOpenRefs(next);
  };
  const collapseAll = () => setOpenRefs({});

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="max-w-3xl mb-8">
        <p className="text-sm font-semibold text-accent-text uppercase tracking-wide mb-2">Corpus local</p>
        <h1 className="font-serif text-3xl sm:text-4xl text-ink">Références juridiques</h1>
        <p className="mt-3 text-ink-muted leading-relaxed">
          Corpus local utilisé par les agents. Chaque référence indique sa source, son statut de vérification et les extraits indexés. Les textes marqués « à vérifier » ont été extraits automatiquement et doivent être relus contre la source officielle.
        </p>
      </div>

      <div className="bg-gold-light border border-gold/25 rounded-2xl p-5 mb-6 flex gap-3">
        <AlertTriangle className="text-gold-dark shrink-0 mt-0.5" size={20} aria-hidden="true" />
        <div className="text-sm text-ink">
          <p className="font-semibold">Règle de fiabilité</p>
          <p className="mt-1 text-ink-muted leading-relaxed">Aucun article n'est inventé. Un texte n'est marqué « vérifié » qu'après relecture humaine contre la source officielle. Les entrées de démonstration sont fictives et clairement étiquetées.</p>
        </div>
      </div>

      <div className="bg-surface border border-line rounded-2xl p-4 mb-6 shadow-sm">
        <div className="grid sm:grid-cols-[1fr_auto_auto] gap-3 items-end">
          <label className="block">
            <span className="block text-sm font-medium text-ink mb-1.5">Rechercher dans le corpus</span>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle" aria-hidden="true" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ex. salaire, licenciement, article 34..." className="w-full pl-9 pr-3 py-2.5 border border-line-strong rounded-xl bg-surface text-ink placeholder:text-ink-subtle" />
            </div>
          </label>
          <label className="block">
            <span className="block text-sm font-medium text-ink mb-1.5">Statut</span>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as "all" | VerificationStatus)} className="w-full px-3 py-2.5 border border-line-strong rounded-xl bg-surface text-ink min-w-[180px]">
              {statusFilterOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
          <label className="inline-flex items-center gap-3 text-sm text-ink bg-surface-alt border border-line rounded-xl px-4 py-2.5 self-end">
            <input type="checkbox" checked={showDemo} onChange={(e) => setShowDemo(e.target.checked)} className="rounded border-line text-brand focus:ring-gold" />
            <span>Afficher la démo</span>
          </label>
        </div>
        <div className="mt-3 flex gap-3 text-xs">
          <button type="button" onClick={expandAll} className="text-brand hover:underline">Tout déplier</button>
          <button type="button" onClick={collapseAll} className="text-ink-muted hover:underline">Tout replier</button>
          {q && <span className="text-ink-subtle ml-auto">Filtre actif : « {query} »</span>}
        </div>
      </div>

      <div className="space-y-8">
        {filtered.map(({ corpus, references }) => {
          const stats = corpusStats(corpus);
          return (
            <section key={corpus.name} className="bg-surface border border-line rounded-2xl overflow-hidden shadow-sm">
              <div className="px-6 py-5 border-b border-line bg-surface-alt">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div>
                    <h2 className="font-semibold text-ink text-xl">{corpus.name}</h2>
                    <p className="text-sm text-ink-muted mt-1.5 leading-relaxed">{corpus.description}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="px-3 py-1.5 rounded-full bg-surface border border-line text-ink-muted">{stats.refs} références</span>
                    <span className="px-3 py-1.5 rounded-full bg-surface border border-line text-ink-muted">{stats.articles} articles/index</span>
                    {stats.demo > 0 && <span className="px-3 py-1.5 rounded-full bg-status-demo-bg text-status-demo border border-status-demo/20">{stats.demo} démo</span>}
                    {stats.toVerify > 0 && <span className="px-3 py-1.5 rounded-full bg-status-warn-bg text-status-warn border border-status-warn/20">{stats.toVerify} à vérifier</span>}
                    {stats.verified > 0 && <span className="px-3 py-1.5 rounded-full bg-status-ok-bg text-status-ok border border-status-ok/20">{stats.verified} vérifié(s)</span>}
                  </div>
                </div>
                <p className="text-xs text-ink-subtle mt-3">Mise à jour : {corpus.last_updated} · Juridiction : {corpus.jurisdiction}</p>
              </div>

              <div className="divide-y divide-line">
                {references.length === 0 && (
                  <p className="p-6 text-sm text-ink-muted">Aucune référence ne correspond au filtre.</p>
                )}
                {references.map((ref) => {
                  const isOpen = !!openRefs[ref.id];
                  const hasPlaceholder = ref.articles.some((a) => a.text.startsWith("[TEXTE OFFICIEL À AJOUTER]") || a.text.startsWith("[ORIENTATION À VÉRIFIER]"));
                  return (
                    <article key={ref.id} className="p-6">
                      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <BookMarked size={18} className="text-brand shrink-0" aria-hidden="true" />
                            <h3 className="font-semibold text-ink text-lg">{ref.title}</h3>
                            <StatusBadge status={ref.verification_status} label={statusLabel[ref.verification_status]} />
                          </div>
                          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-subtle">
                            <span>ID : <code className="bg-surface-alt px-1.5 py-0.5 rounded text-ink-muted">{ref.id}</code></span>
                            <span>Type : {ref.document_type}</span>
                            <span className="inline-flex items-center gap-1"><Calendar size={12} aria-hidden="true" /> Publication : {ref.publication_date ?? "non renseignée"}</span>
                            <span className="inline-flex items-center gap-1"><ShieldCheck size={12} aria-hidden="true" /> Vérification : {ref.verification_date ?? "non vérifiée"}</span>
                            <span>{ref.articles.length} article(s)</span>
                          </div>
                          <div className="mt-3 text-sm flex flex-wrap gap-3">
                            {ref.document_url && (
                              <a href={ref.document_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-brand hover:text-brand-dark hover:underline break-all">
                                <FileText size={14} aria-hidden="true" /> Ouvrir le PDF fourni
                              </a>
                            )}
                            {ref.related_sources?.map((source) => (
                              <a key={source.url} href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-brand hover:text-brand-dark hover:underline break-all">
                                <FileText size={14} aria-hidden="true" /> {source.title}
                              </a>
                            ))}
                          </div>
                          {ref.source_note && <p className="text-xs text-ink-muted mt-2 leading-relaxed">{ref.source_note}</p>}
                          {ref.verification_status === "to_verify" && (
                            <p className="mt-3 text-xs text-status-warn bg-status-warn-bg border border-status-warn/20 rounded-lg px-3 py-2 inline-flex items-start gap-2">
                              <AlertTriangle size={14} className="shrink-0 mt-0.5" aria-hidden="true" />
                              <span>Texte extrait automatiquement / à vérifier : relire chaque article contre la source officielle avant usage. {hasPlaceholder ? "Contient des emplacements non remplacés." : ""}</span>
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleRef(ref.id)}
                          className="inline-flex items-center gap-2 text-sm px-3 py-2 rounded-lg border border-line bg-surface hover:bg-surface-alt text-ink shrink-0"
                          aria-expanded={isOpen}
                          aria-controls={`ref-${ref.id}`}
                        >
                          {isOpen ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
                          {isOpen ? "Masquer les articles" : "Voir les articles"}
                        </button>
                      </div>

                      {isOpen && (
                        <div id={`ref-${ref.id}`} className="mt-5 space-y-3">
                          {ref.articles.map((art, i) => (
                            <div key={i} className="bg-surface-alt border border-line rounded-xl p-4">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-semibold text-brand bg-brand-light px-2.5 py-1 rounded-md">{art.number}</span>
                                {art.title && <span className="text-sm font-medium text-ink">{art.title}</span>}
                                <StatusBadge status={ref.verification_status} label={statusLabel[ref.verification_status]} className="ml-auto" />
                              </div>
                              <p className="mt-2.5 text-sm text-ink-muted whitespace-pre-wrap leading-relaxed">{art.text}</p>
                              {art.keywords && art.keywords.length > 0 && (
                                <p className="mt-3 text-[11px] text-ink-subtle">Mots-clés : {art.keywords.join(", ")}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                      {!isOpen && (
                        <p className="mt-3 text-xs text-ink-subtle inline-flex items-center gap-1.5"><FileText size={13} aria-hidden="true" /> {ref.articles.length} article(s) indexé(s) — cliquer sur « Voir les articles » pour les lire.</p>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
