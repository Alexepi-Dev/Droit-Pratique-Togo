import { useEffect, useState } from "react";
import { Save, Trash2, Shield, Sliders, Server, CheckCircle } from "lucide-react";

const KEY = "dpt_settings_v1";

type Settings = {
  maxDepth: number;
  maxAgentCalls: number;
  maxDurationMs: number;
  maxRetriesPerAgent: number;
};

const defaults: Settings = {
  maxDepth: 3,
  maxAgentCalls: 8,
  maxDurationMs: 30000,
  maxRetriesPerAgent: 2,
};

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return { ...defaults, ...parsed };
  } catch { return defaults; }
}

export function SettingsPage() {
  const [s, setS] = useState<Settings>(defaults);
  const [saved, setSaved] = useState(false);

  useEffect(() => { setS(load()); }, []);

  function save() {
    localStorage.setItem(KEY, JSON.stringify(s));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function clearAll() {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY + "_session");
    sessionStorage.removeItem("dpt_session");
    setS(defaults);
    setSaved(false);
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <p className="text-sm font-semibold text-accent-text uppercase tracking-wide mb-2">Contrôle utilisateur</p>
      <h1 className="font-serif text-3xl sm:text-4xl text-ink">Paramètres</h1>
      <p className="mt-3 text-ink-muted leading-relaxed">Configurez les limites d'exécution et la confidentialité. Le mode IA est géré côté serveur.</p>

      <div className="mt-8 space-y-6">
        <section className="bg-surface border border-line rounded-2xl p-6 shadow-sm">
          <h2 className="font-semibold text-ink text-lg flex items-center gap-2">
            <Server size={18} className="text-brand" aria-hidden="true" />
            Mode IA : Serveur (clé configurée côté serveur)
          </h2>
          <div className="mt-4 flex items-center gap-3">
            <CheckCircle size={20} className="text-status-ok shrink-0" aria-hidden="true" />
            <div className="text-sm text-ink-muted leading-relaxed">
              <p className="font-medium text-ink">Mode IA serveur actif</p>
              <p>La clé API Groq est stockée uniquement dans les variables d'environnement du serveur (<code className="bg-surface-alt px-1.5 py-0.5 rounded text-xs">LLM_API_KEY</code>). Elle n'est jamais exposée au navigateur.</p>
              <p>Fournisseur : <code className="bg-surface-alt px-1.5 py-0.5 rounded text-xs">Groq</code> · Modèle : <code className="bg-surface-alt px-1.5 py-0.5 rounded text-xs">allam-2-7b</code></p>
            </div>
          </div>
        </section>

        <section className="bg-surface border border-line rounded-2xl p-6 shadow-sm">
          <h2 className="font-semibold text-ink text-lg flex items-center gap-2"><Sliders size={18} className="text-brand" aria-hidden="true" /> Limites d'exécution</h2>
          <p className="text-sm text-ink-muted mt-2 leading-relaxed">Bornes de sécurité appliquées au runtime agentique.</p>
          <div className="mt-5 grid sm:grid-cols-2 gap-4">
            <label className="text-sm">
              <span className="block text-ink-muted mb-1.5">Profondeur maximale</span>
              <input type="number" min={1} max={10} value={s.maxDepth} onChange={(e) => setS({ ...s, maxDepth: Number(e.target.value) })} className="w-full border border-line rounded-xl px-3 py-2.5 bg-surface text-ink" />
            </label>
            <label className="text-sm">
              <span className="block text-ink-muted mb-1.5">Nombre maximal d'appels d'agents</span>
              <input type="number" min={1} max={30} value={s.maxAgentCalls} onChange={(e) => setS({ ...s, maxAgentCalls: Number(e.target.value) })} className="w-full border border-line rounded-xl px-3 py-2.5 bg-surface text-ink" />
            </label>
            <label className="text-sm">
              <span className="block text-ink-muted mb-1.5">Durée maximale (ms)</span>
              <input type="number" min={5000} max={120000} step={1000} value={s.maxDurationMs} onChange={(e) => setS({ ...s, maxDurationMs: Number(e.target.value) })} className="w-full border border-line rounded-xl px-3 py-2.5 bg-surface text-ink" />
            </label>
            <label className="text-sm">
              <span className="block text-ink-muted mb-1.5">Tentatives max par agent</span>
              <input type="number" min={1} max={5} value={s.maxRetriesPerAgent} onChange={(e) => setS({ ...s, maxRetriesPerAgent: Number(e.target.value) })} className="w-full border border-line rounded-xl px-3 py-2.5 bg-surface text-ink" />
            </label>
          </div>
        </section>

        <section className="bg-surface border border-line rounded-2xl p-6 shadow-sm">
          <h2 className="font-semibold text-ink text-lg flex items-center gap-2"><Shield size={18} className="text-brand" aria-hidden="true" /> Confidentialité</h2>
          <ul className="mt-4 text-sm text-ink-muted space-y-2.5 list-disc pl-5 leading-relaxed">
            <li>Le site pair ne reçoit que la question minimale après votre consentement explicite.</li>
            <li>Vous pouvez effacer les paramètres et la session locale à tout moment.</li>
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            <button onClick={save} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand text-white text-sm font-medium hover:bg-brand-dark transition-colors"><Save size={16} aria-hidden="true" /> Enregistrer les limites</button>
            <button onClick={clearAll} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-status-error/30 text-status-error text-sm hover:bg-status-error-bg transition-colors"><Trash2 size={16} aria-hidden="true" /> Effacer la session et les paramètres</button>
            {saved && <span className="text-sm text-status-ok self-center font-medium">Paramètres enregistrés.</span>}
          </div>
        </section>
      </div>
    </div>
  );
}
