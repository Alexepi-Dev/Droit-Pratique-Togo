import { ArrowRight, BookOpen, Lock, MessageSquare, Network, Search, FileText, ShieldCheck, Landmark, Users, ClipboardList } from "lucide-react";
import { Link } from "react-router-dom";

const exemples = [
  "Mon employeur ne m'a pas payé depuis 3 mois. Que puis-je faire ?",
  "Quels documents sont utiles pour contester un licenciement ?",
  "Comment rédiger une lettre de réclamation de salaire impayé ?",
  "Quelle est la différence entre démission et licenciement ?",
];

const domaines = [
  {
    titre: "Droit du travail",
    statut: "Disponible",
    description: "Contrat, salaire impayé, licenciement, démission, congés, droits et obligations générales.",
    icon: Landmark,
    accent: "bg-brand",
    iconClass: "bg-brand-light text-brand",
    badgeClass: "bg-status-ok-bg text-status-ok border-status-ok/20",
  },
  {
    titre: "Droit de la famille",
    statut: "Bientôt",
    description: "Mariage, filiation, succession, divorce, obligations familiales. Emplacement prévu dans le réseau.",
    icon: Users,
    accent: "bg-gold",
    iconClass: "bg-gold-light text-gold-dark",
    badgeClass: "bg-surface-alt text-ink-muted border-line",
  },
  {
    titre: "Démarches administratives",
    statut: "Via site pair",
    description: "Documents potentiels, orientation vers les institutions compétentes, vérifications à faire.",
    icon: ClipboardList,
    accent: "bg-accent",
    iconClass: "bg-accent-light text-accent-text",
    badgeClass: "bg-accent-light text-accent-text border-accent/20",
  },
];

const etapes = [
  { icon: MessageSquare, titre: "Vous posez une question", texte: "Expliquez votre situation en langage simple." },
  { icon: Search, titre: "Les agents cherchent", texte: "Le réseau consulte le corpus local et délègue au spécialiste." },
  { icon: FileText, titre: "Vous recevez une réponse sourcée", texte: "Références, prudence, et brouillon de lettre si utile." },
];

export function HomePage() {
  return (
    <div>
      <section className="hero-surface text-white relative overflow-hidden">
        <div className="absolute inset-0 kente-overlay-dark pointer-events-none" aria-hidden="true" />
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-gold/10 blur-3xl pointer-events-none" aria-hidden="true" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24 grid lg:grid-cols-2 gap-12 items-center">
          <div className="animate-fade-in">
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-gold tracking-wide uppercase mb-5">
              <span className="w-8 h-px bg-gold" aria-hidden="true" />
              Information juridique au Togo
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.4rem] leading-[1.12] font-semibold text-white">
              Comprendre vos droits.
              <span className="block mt-2">
                <span className="gold-underline text-white">Avec des sources vérifiées.</span>
              </span>
            </h1>
            <p className="mt-7 text-lg text-white/82 leading-relaxed max-w-xl">
              Droit Pratique Togo vous aide à comprendre une situation juridique, à trouver les références utiles et à préparer une première démarche. Les réponses sont générales, prudentes et appuyées par des sources.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                to="/assistant"
                className="inline-flex items-center gap-2 bg-gold hover:bg-gold-dark text-brand-dark px-6 py-3.5 rounded-xl font-semibold transition-colors duration-150 shadow-sm"
              >
                Poser une question
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link
                to="/references"
                className="inline-flex items-center gap-2 border border-white/35 hover:bg-white/10 text-white px-6 py-3.5 rounded-xl font-semibold transition-colors duration-150"
              >
                Voir les références
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-white/72">
              <span className="inline-flex items-center gap-2"><ShieldCheck size={16} className="text-gold" aria-hidden="true" />Sources citées</span>
              <span className="inline-flex items-center gap-2"><Lock size={16} className="text-gold" aria-hidden="true" />Données sous votre contrôle</span>
              <span className="inline-flex items-center gap-2"><Network size={16} className="text-gold" aria-hidden="true" />Réseau d'agents ouvert</span>
            </div>
          </div>

          <div className="bg-surface/95 text-ink rounded-2xl border border-white/30 shadow-xl p-6 sm:p-7 backdrop-blur animate-slide-in">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <p className="text-xs font-semibold tracking-wide uppercase text-accent-text">Essayer maintenant</p>
                <h2 className="font-serif text-2xl text-ink mt-1">Posez une question</h2>
              </div>
              <div className="w-11 h-11 rounded-xl bg-gold-light text-gold-dark flex items-center justify-center shrink-0">
                <MessageSquare size={22} aria-hidden="true" />
              </div>
            </div>
            <p className="text-sm text-ink-muted mb-5 leading-relaxed">
              Décrivez votre situation. L'assistant vous oriente, recherche dans le corpus et affiche les références utilisées.
            </p>
            <div className="space-y-3">
              {exemples.map((q) => (
                <Link
                  key={q}
                  to={`/assistant?q=${encodeURIComponent(q)}`}
                  className="group flex items-start gap-3 p-3.5 rounded-xl border border-line bg-surface-alt hover:bg-brand-light hover:border-brand/25 transition-colors duration-150"
                >
                  <span className="mt-0.5 w-6 h-6 rounded-full bg-white border border-line text-brand flex items-center justify-center shrink-0 group-hover:border-brand/25">
                    <ArrowRight size={13} aria-hidden="true" />
                  </span>
                  <span className="text-sm text-ink leading-relaxed">{q}</span>
                </Link>
              ))}
            </div>
            <p className="mt-5 text-xs text-ink-subtle">
              Exemple de démonstration : aucune réponse n'est un conseil juridique personnalisé.
            </p>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-page/20 to-transparent pointer-events-none" aria-hidden="true" />
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16" aria-labelledby="comment-ca-marche">
        <div className="max-w-2xl mb-10">
          <p className="text-sm font-semibold text-accent-text uppercase tracking-wide mb-2">Comment ça marche</p>
          <h2 id="comment-ca-marche" className="font-serif text-3xl text-ink">Une réponse claire, en trois étapes</h2>
          <p className="mt-3 text-ink-muted">Un parcours simple pour passer d'une question à une orientation sourcée.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6 relative">
          <div className="hidden md:block absolute top-10 left-[16%] right-[16%] h-px bg-line" aria-hidden="true" />
          {etapes.map((e, i) => {
            const Icon = e.icon;
            return (
              <div key={e.titre} className="relative bg-surface border border-line rounded-2xl p-6 shadow-sm">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 rounded-xl bg-brand text-white flex items-center justify-center shadow-sm relative z-10">
                    <Icon size={22} aria-hidden="true" />
                  </div>
                  <span className="text-xs font-bold tracking-widest text-gold-dark uppercase">Étape {i + 1}</span>
                </div>
                <h3 className="font-semibold text-ink text-lg">{e.titre}</h3>
                <p className="mt-2 text-sm text-ink-muted leading-relaxed">{e.texte}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-surface-alt/70 border-y border-line-soft">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="max-w-2xl mb-10">
            <p className="text-sm font-semibold text-accent-text uppercase tracking-wide mb-2">Domaines couverts</p>
            <h2 className="font-serif text-3xl text-ink">Des domaines utiles, construits progressivement</h2>
            <p className="mt-3 text-ink-muted">Le réseau commence par le droit du travail et s'étend à d'autres besoins juridiques courants.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {domaines.map((d) => {
              const Icon = d.icon;
              return (
                <div key={d.titre} className="group bg-surface border border-line rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
                  <div className={`h-1.5 ${d.accent}`} aria-hidden="true" />
                  <div className="p-6">
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${d.iconClass}`}>
                        <Icon size={22} aria-hidden="true" />
                      </div>
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full border text-xs font-medium ${d.badgeClass}`}>{d.statut}</span>
                    </div>
                    <h3 className="font-semibold text-ink text-lg">{d.titre}</h3>
                    <p className="mt-2 text-sm text-ink-muted leading-relaxed">{d.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="relative hero-surface text-white rounded-2xl p-8 sm:p-10 overflow-hidden">
          <div className="absolute inset-0 kente-overlay-dark opacity-50 pointer-events-none" aria-hidden="true" />
          <div className="relative grid lg:grid-cols-[1fr_auto] gap-8 items-center">
            <div>
              <p className="text-sm font-semibold text-gold uppercase tracking-wide mb-2">Un projet ouvert</p>
              <h2 className="font-serif text-2xl sm:text-3xl">Pourquoi un réseau d'agents ?</h2>
              <p className="mt-4 text-white/82 leading-relaxed max-w-3xl">
                Chaque site publie un manifeste et un réseau d'agents. Le site principal peut déléguer une question à un spécialiste local ou à un site pair indépendant, après votre accord. Cela permet une information plus modulaire, transparente et interopérable.
              </p>
              <div className="mt-6 flex flex-wrap gap-3 text-sm">
                <span className="inline-flex items-center gap-2 bg-white/10 border border-white/15 px-3 py-1.5 rounded-full"><BookOpen size={15} className="text-gold" aria-hidden="true" />Sources visibles</span>
                <span className="inline-flex items-center gap-2 bg-white/10 border border-white/15 px-3 py-1.5 rounded-full"><Network size={15} className="text-gold" aria-hidden="true" />Interopérable</span>
                <span className="inline-flex items-center gap-2 bg-white/10 border border-white/15 px-3 py-1.5 rounded-full"><ShieldCheck size={15} className="text-gold" aria-hidden="true" />Consentement avant appel pair</span>
              </div>
            </div>
            <Link
              to="/reseau"
              className="inline-flex items-center justify-center gap-2 bg-gold hover:bg-gold-dark text-brand-dark px-6 py-3.5 rounded-xl font-semibold transition-colors duration-150 shrink-0"
            >
              Voir le réseau
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
