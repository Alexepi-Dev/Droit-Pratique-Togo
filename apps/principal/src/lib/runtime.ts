import type { RuntimeLimits, SearchHit } from "./types";
import { getActiveCorpus, searchLegalCorpus } from "./corpus";
import { generateLetterDraft, type LetterKind } from "./letters";

export type AiMode = "demo" | "server";

export interface RuntimeSettings {
  mode: AiMode;
  proxyUrl: string; // ex: /api/chat
  limits: RuntimeLimits;
  peerOrigin: string; // ex http://localhost:5174
}

export interface RuntimeEvent {
  type: "agent_start" | "agent_end" | "tool_call" | "tool_result" | "delegation" | "consent_request" | "consent_result" | "error" | "done" | "source";
  agent?: string;
  label: string;
  detail?: string;
  data?: unknown;
}

export interface ConsentDecision {
  allowed: boolean;
}

export type ConsentHandler = (info: {
  peerName: string;
  peerOrigin: string;
  peerCapabilities: string[];
  purpose: string;
  dataToSend: string;
}) => Promise<ConsentDecision>;

export type EventHandler = (ev: RuntimeEvent) => void;

type ChatMsg = { role: "system" | "user" | "assistant" | "tool"; content: string; name?: string; tool_call_id?: string; tool_calls?: any[] };

const DISCLAIMER = "Cette réponse fournit une information juridique générale et ne constitue pas un conseil juridique personnalisé. Pour une situation particulière ou urgente, consultez un professionnel du droit ou une structure d'aide juridique compétente.";

function nowMs() { return Date.now(); }

export class AgentRuntime {
  settings: RuntimeSettings;
  onEvent: EventHandler;
  onConsent: ConsentHandler;
  stopped = false;
  agentCalls = 0;
  startedAt = 0;
  sources: SearchHit[] = [];

  constructor(settings: RuntimeSettings, onEvent: EventHandler, onConsent: ConsentHandler) {
    this.settings = settings;
    this.onEvent = onEvent;
    this.onConsent = onConsent;
  }

  stop() { this.stopped = true; }

  private checkLimits(depth: number) {
    if (this.stopped) throw new Error("Exécution arrêtée par l'utilisateur.");
    if (depth > this.settings.limits.maxDepth) throw new Error(`Limite atteinte : profondeur maximale (${this.settings.limits.maxDepth}).`);
    if (this.agentCalls > this.settings.limits.maxAgentCalls) throw new Error(`Limite atteinte : nombre maximal d'appels d'agents (${this.settings.limits.maxAgentCalls}).`);
    if (nowMs() - this.startedAt > this.settings.limits.maxDurationMs) throw new Error(`Limite atteinte : durée maximale (${this.settings.limits.maxDurationMs} ms).`);
  }

  async run(userQuery: string): Promise<{ answer: string; sources: SearchHit[] }> {
    this.startedAt = nowMs();
    this.agentCalls = 0;
    this.sources = [];
    this.stopped = false;

    const [manifest, network] = await Promise.all([
      fetch("/agent-manifest.json").then((r) => { if (!r.ok) throw new Error("Impossible de charger agent-manifest.json"); return r.json(); }),
      fetch("/droit_pratique_togo.network.json").then((r) => { if (!r.ok) throw new Error("Impossible de charger le réseau"); return r.json(); }),
    ]);

    this.onEvent({ type: "delegation", agent: "systeme", label: "Réseau chargé", detail: `${manifest.networks?.[0]?.name} (${network.tools?.length || 0} agents)` });

    const frontName = manifest.networks?.[0]?.front_man || "accueil";
    const answer = await this.runAgent(frontName, network, userQuery, 1, manifest);
    this.onEvent({ type: "done", label: "Exécution terminée" });
    return { answer, sources: this.sources };
  }

  private getAgentDef(network: any, name: string) {
    return (network.tools || []).find((t: any) => t.name === name);
  }

  private async runAgent(name: string, network: any, request: string, depth: number, manifest: any): Promise<string> {
    this.checkLimits(depth);
    this.agentCalls += 1;
    if (this.agentCalls > this.settings.limits.maxAgentCalls) throw new Error(`Limite atteinte : nombre maximal d'appels d'agents (${this.settings.limits.maxAgentCalls}).`);

    const def = this.getAgentDef(network, name);
    if (!def) return `Agent introuvable: ${name}`;

    this.onEvent({ type: "agent_start", agent: name, label: `Agent ${name} démarre`, detail: def.function?.description });

    // Cas spécial: agent-famille (version ultérieure)
    if (name === "agent-famille") {
      const msg = `Le domaine « droit de la famille » (mariage, filiation, succession, divorce, obligations familiales) est prévu dans l'architecture, mais sera développé dans une version ultérieure. Je ne peux pas inventer de règle juridique. Pour une situation concrète, consultez un professionnel du droit ou une structure d'aide juridique compétente au Togo.\n\n${DISCLAIMER}`;
      this.onEvent({ type: "agent_end", agent: name, label: `Agent ${name} a répondu (domaine non activé)` });
      return msg;
    }

    // Mode démo (sans LLM) : comportement déterministe basé sur les actions
    if (this.settings.mode === "demo") {
      const result = await this.runDemoAgent(name, def, network, request, depth, manifest);
      this.onEvent({ type: "agent_end", agent: name, label: `Agent ${name} a terminé` });
      return result;
    }

    // Mode IA serveur ou BYOK : appel LLM OpenAI-compatible avec tool calling
    const result = await this.runLlmAgent(name, def, network, request, depth, manifest);
    this.onEvent({ type: "agent_end", agent: name, label: `Agent ${name} a terminé` });
    return result;
  }

  private async maybeCallPeerForDemarches(request: string, manifest: any): Promise<string | null> {
    // Appel pair spécifique aux démarches après consentement
    return await this.maybeCallPeer(request, manifest);
  }

  private async runDemoAgent(name: string, _def: any, network: any, request: string, depth: number, manifest: any): Promise<string> {
    if (name === "agent-travail") {
      this.onEvent({ type: "tool_call", agent: name, label: "search_legal_corpus", detail: request });
      // Mode sans clé: chercher aussi dans le corpus réel (textes extraits) et
      // conserver le corpus démo fictif pour les présentations. Les résultats
      // "verified" sont classés avant "to_verify" par le moteur de recherche.
      const demoCorpus = getActiveCorpus(true);
      const realCorpus = getActiveCorpus(false);
      const demoHits = searchLegalCorpus(request, demoCorpus, 4);
      const realHits = searchLegalCorpus(request, realCorpus, 6);
      const seen = new Set<string>();
      const hits: SearchHit[] = [];
      for (const h of [...realHits, ...demoHits]) {
        const k = `${h.reference_id}::${h.article_number}`;
        if (seen.has(k)) continue;
        seen.add(k); hits.push(h);
      }
      // tri final: score puis verified > to_verify > demo
      const rank = { verified: 0, to_verify: 1, demo: 2 } as const;
      hits.sort((a,b)=> b.score-a.score || (rank[a.verification_status]-rank[b.verification_status]));
      const top = hits.slice(0, 5);
      this.sources.push(...top);
      for (const h of top.slice(0, 4)) this.onEvent({ type: "source", agent: name, label: `${h.reference_title} — ${h.article_number}`, data: h });
      this.onEvent({ type: "tool_result", agent: name, label: "search_legal_corpus", detail: `${top.length} résultat(s) (${realHits.length} réel, ${demoHits.length} démo)` });
      return this.composeWorkAnswer(request, top);
    }

    // accueil: routage simple
    const domain = detectDomain(request);
    if (domain === "famille") {
      this.onEvent({ type: "delegation", agent: name, label: "Délégation vers agent-famille" });
      return await this.runAgent("agent-famille", network, request, depth + 1, manifest);
    }
    if (domain === "travail" || domain === "inconnu") {
      this.onEvent({ type: "delegation", agent: name, label: "Délégation vers agent-travail" });
      const work = await this.runAgent("agent-travail", network, request, depth + 1, manifest);

      // Option démarches via pair (si pertinent)
      if (/(salaire|licenci|document|d[eé]marche|contester)/.test(request.toLowerCase())) {
        const peerAnswer = await this.maybeCallPeer(request, manifest);
        if (peerAnswer) return work + "\n\n---\n\nOrientation démarches (site pair) :\n" + peerAnswer;
      }
      return work;
    }
    if (domain === "demarches") {
      // Demander d'abord le consentement pour contacter le site pair avant tout appel
      const peerAnswer = await this.maybeCallPeerForDemarches(request, manifest);
      if (peerAnswer) return peerAnswer;
      // Fallback local : agent-travail (les démarches relèvent du droit du travail)
      this.onEvent({ type: "delegation", agent: name, label: "Pair indisponible, fallback agent-travail" });
      return await this.runAgent("agent-travail", network, request, depth + 1, manifest);
    }
    return "Je n'ai pas pu identifier le domaine. Reformulez votre question (travail, famille, démarches).\n\n" + DISCLAIMER;
  }

  private composeWorkAnswer(query: string, hits: SearchHit[], _manifest?: unknown): string {
    const usable = hits.filter((h) => !h.excerpt.startsWith("[TEXTE OFFICIEL À AJOUTER]") && !h.excerpt.startsWith("[ORIENTATION À VÉRIFIER]"));
    const demoHits = usable.filter((h) => h.verification_status === "demo");
    const realHits = usable.filter((h) => h.verification_status !== "demo");
    let answer = "";
    if (usable.length > 0) {
      const showReal = realHits.length > 0;
      const shown = (showReal ? realHits : demoHits).slice(0, 4);
      const isDemoOnly = !showReal;
      answer += isDemoOnly
        ? "⚠️ Mode démo : les extraits ci-dessous sont des EXEMPLES FICTIFS pour montrer le fonctionnement du réseau. Ils ne constituent pas des textes juridiques réels.\n\n"
        : "Voici les éléments trouvés dans le corpus local :\n\n";
      answer += "Sur la base des sources retrouvées :\n";
      if (/(salaire|impay)/.test(query.toLowerCase())) {
        answer += "- Rassemblez les preuves (contrat, bulletins de paie, échanges écrits, décompte des sommes dues).\n- Adressez une réclamation écrite claire à l'employeur (dates, montants, délai de régularisation).\n- Conservez une copie de la lettre et la preuve d'envoi/remise.\n- Si la situation persiste, vous pouvez vous orienter vers l'inspection du travail compétente ou un professionnel du droit pour vérifier les options applicables à votre cas.\n";
      } else if (/(licenci|contest)/.test(query.toLowerCase())) {
        answer += "- Demandez par écrit les motifs et les documents de fin de contrat.\n- Rassemblez contrat, courriers, attestations, bulletins de paie et tout élément de preuve.\n- Faites vérifier les délais et voies de recours applicables par une source officielle ou un professionnel du droit.\n";
      } else {
        answer += "- J'ai retrouvé des références liées à votre question. Consultez les extraits cités ci-dessous.\n- Vérifiez la version officielle des textes avant toute démarche.\n";
      }
      answer += "\nRéférences utilisées :\n" + shown.map((h) => `- ${h.reference_title} — ${h.article_number}${h.article_title ? ` (${h.article_title})` : ""} [statut: ${h.verification_status === "verified" ? "vérifié" : h.verification_status === "demo" ? "démo fictif" : "à vérifier"}] [source: ${h.source}]`).join("\n");
      answer += "\n\nPoints à vérifier / informations manquantes : dates exactes, montants, preuves, version officielle applicable du texte, compétence de l'autorité à saisir.";
    } else {
      answer = "Je ne dispose pas actuellement de sources suffisamment vérifiées pour répondre avec fiabilité à cette question. Le corpus local contient des références à vérifier ou des emplacements à compléter. Vous pouvez consulter les références dans l'onglet « Références juridiques » et ajouter des textes officiels vérifiés.";
    }
    answer += `\n\n${DISCLAIMER}`;
    return answer;
  }

  private async maybeCallPeer(request: string, _manifest: any): Promise<string | null> {
    const peerOrigin = this.settings.peerOrigin;
    this.onEvent({ type: "consent_request", label: "Consentement requis pour contacter le site pair", detail: peerOrigin });
    const minimal = request.slice(0, 160);

    // We first check peer manifest to show real capabilities
    let peerName = "Annuaire des démarches (agent-demarches)";
    let peerCapabilities: string[] = ["Orientation démarches générales", "Documents potentiellement nécessaires", "Institutions à confirmer"];
    try {
      const m = await fetch(`${peerOrigin}/agent-manifest.json`);
      if (m.ok) {
        const pm = await m.json();
        peerName = pm.brand || pm.networks?.[0]?.name || peerName;
        const desc = pm.networks?.[0]?.description;
        if (desc) peerCapabilities = [desc];
      }
    } catch { /* on demandera quand même */ }

    const decision = await this.onConsent({
      peerName,
      peerOrigin,
      peerCapabilities,
      purpose: "Obtenir une orientation générale sur les démarches liées à votre question.",
      dataToSend: `Question transmise (minimale) : « ${minimal}${request.length > 160 ? "…" : ""} »`,
    });

    if (!decision.allowed) {
      this.onEvent({ type: "consent_result", label: "Consentement refusé", detail: "Aucun appel au site pair." });
      return null;
    }
    this.onEvent({ type: "consent_result", label: "Consentement donné", detail: peerOrigin });

    try {
      // Découverte conforme: manifest à la base, puis network
      const pm = await fetch(`${peerOrigin}/agent-manifest.json`);
      if (!pm.ok) throw new Error(`Manifeste pair inaccessible (${pm.status})`);
      const peerManifest = await pm.json();
      const net = peerManifest.networks?.[0];
      if (!net) throw new Error("Aucun réseau dans le manifeste pair");
      const netUrl = new URL(net.hocon.replace(/^\.\//, ""), peerOrigin + "/").toString();
      const nr = await fetch(netUrl);
      if (!nr.ok) throw new Error(`Définition réseau pair inaccessible (${nr.status})`);
      const peerNetwork = await nr.json();
      this.onEvent({ type: "delegation", agent: "accueil", label: "Appel du réseau pair", detail: `${peerManifest.brand || net.name} @ ${peerOrigin}` });

      // Exécution minimale du pair: si mode IA actif, appeler LLM avec instructions du front agent pair.
      // Sinon, fallback déterministe local.
      const front = (peerNetwork.tools || []).find((t: any) => t.name === net.front_man) || (peerNetwork.tools || [])[0];
      if (this.settings.mode !== "demo") {
        const sys = (front?.instructions || "Tu es un agent d'orientation administrative.") + "\n\n" + DISCLAIMER;
        const answer = await this.callLlm([{ role: "system", content: sys }, { role: "user", content: minimal }]);
        return answer;
      }
      // Fallback déterministe
      return localPeerAnswer(minimal);
    } catch (e: any) {
      this.onEvent({ type: "error", label: "Site pair indisponible", detail: e?.message || String(e) });
      return null;
    }
  }

  private async runLlmAgent(name: string, def: any, network: any, request: string, depth: number, manifest: any): Promise<string> {
    const instructions = (def.instructions || "").replaceAll("{disclaimer}", DISCLAIMER).replaceAll("{grounding}", "Utilise uniquement les sources disponibles.");
    const messages: ChatMsg[] = [
      { role: "system", content: instructions },
      { role: "user", content: request }
    ];

    const tools = this.buildToolsForAgent(name, def, network);
    let loops = 0;
    while (loops < 6) {
      loops++;
      this.checkLimits(depth);
      const response = await this.callLlmRaw(messages, tools);
      const msg = response.choices?.[0]?.message;
      if (!msg) throw new Error("Réponse IA invalide.");
      if (msg.tool_calls && msg.tool_calls.length > 0) {
        messages.push({ role: "assistant", content: msg.content || "", tool_calls: msg.tool_calls });
        for (const tc of msg.tool_calls) {
          const tname = tc.function?.name;
          let args: any = {};
          try { args = JSON.parse(tc.function?.arguments || "{}"); } catch { args = {}; }
          this.onEvent({ type: "tool_call", agent: name, label: tname, detail: JSON.stringify(args).slice(0, 200) });
          const result = await this.execTool(tname, args, network, depth, manifest, request);
          this.onEvent({ type: "tool_result", agent: name, label: tname, detail: typeof result === "string" ? result.slice(0, 200) : JSON.stringify(result).slice(0, 200) });
          messages.push({ role: "tool", tool_call_id: tc.id, name: tname, content: typeof result === "string" ? result : JSON.stringify(result) });
        }
        continue;
      }
      return msg.content || "(Réponse vide)";
    }
    return "Limite de boucle outil atteinte. Veuillez reformuler.\n\n" + DISCLAIMER;
  }

  private buildToolsForAgent(name: string, _def: any, network: any) {
    const tools: any[] = [
      {
        type: "function",
        function: {
          name: "search_legal_corpus",
          description: "Recherche locale dans le corpus juridique (déterministe, sans clé API). Retourne des extraits et métadonnées de provenance.",
          parameters: {
            type: "object",
            properties: { query: { type: "string", description: "Question ou mots-clés" }, limit: { type: "integer", minimum: 1, maximum: 10 } },
            required: ["query"]
          }
        }
      },
      {
        type: "function",
        function: {
          name: "generate_letter_draft",
          description: "Génère un brouillon de lettre (texte simple) à vérifier. Ne jamais envoyer automatiquement.",
          parameters: {
            type: "object",
            properties: {
              kind: { type: "string", enum: ["salaire_impaye", "demande_explication", "demande_documents", "reclamation_generale"] },
              nom: { type: "string" }, destinataire: { type: "string" }, faits: { type: "string" }, demande: { type: "string" }, lieuDate: { type: "string" }
            },
            required: ["kind"]
          }
        }
      }
    ];

    // Délégation vers agents locaux déclarés
    const agentNames = (network.tools || []).map((t: any) => t.name).filter((n: string) => n !== name);
    if (agentNames.length > 0) {
      tools.push({
        type: "function",
        function: {
          name: "delegate_to_agent",
          description: "Déléguer à un agent local du réseau.",
          parameters: { type: "object", properties: { agent: { type: "string", enum: agentNames }, request: { type: "string" } }, required: ["agent", "request"] }
        }
      });
    }
    // Appel pair (si accueil)
    if (name === "accueil") {
      tools.push({
        type: "function",
        function: {
          name: "call_peer_demarches",
          description: "Contacter le site pair Annuaire des démarches (consentement utilisateur requis, données minimales).",
          parameters: { type: "object", properties: { request: { type: "string" } }, required: ["request"] }
        }
      });
    }
    return tools;
  }

  private async execTool(name: string, args: any, network: any, depth: number, manifest: any, originalRequest: string): Promise<any> {
    if (name === "search_legal_corpus") {
      // En mode serveur on utilise le corpus réel (pas démo)
      const active = getActiveCorpus(this.settings.mode === "demo");
      const hits = searchLegalCorpus(String(args.query || originalRequest), active, Math.min(10, Number(args.limit) || 5));
      this.sources.push(...hits);
      for (const h of hits.slice(0, 4)) this.onEvent({ type: "source", agent: "action", label: h.reference_title, data: h });
      return { results: hits.map((h) => ({ reference_id: h.reference_id, reference_title: h.reference_title, source: h.source, verification_status: h.verification_status, verification_date: h.verification_date, article_number: h.article_number, article_title: h.article_title, excerpt: h.excerpt, score: h.score })) };
    }
    if (name === "generate_letter_draft") {
      const draft = generateLetterDraft({
        kind: (args.kind as LetterKind) || "reclamation_generale",
        nom: args.nom || "[Votre nom]",
        adresse: "",
        destinataire: args.destinataire || "[Destinataire]",
        lieuDate: args.lieuDate || "[Lieu], le [date]",
        faits: args.faits || "[Faits]",
        demande: args.demande || "[Demande]",
      });
      return { title: draft.title, body: draft.body, disclaimer: draft.disclaimer };
    }
    if (name === "delegate_to_agent") {
      const agent = String(args.agent);
      const req = String(args.request || originalRequest);
      this.onEvent({ type: "delegation", agent, label: `Délégation vers ${agent}` });
      return await this.runAgent(agent, network, req, depth + 1, manifest);
    }
    if (name === "call_peer_demarches") {
      const req = String(args.request || originalRequest);
      const r = await this.maybeCallPeer(req, manifest);
      return r || "Site pair indisponible ou consentement refusé.";
    }
    return { error: `Outil inconnu: ${name}` };
  }

  private async callLlm(messages: ChatMsg[]): Promise<string> {
    const res = await this.callLlmRaw(messages, []);
    return res.choices?.[0]?.message?.content || "";
  }

  private async callLlmRaw(messages: ChatMsg[], tools: any[]): Promise<any> {
    // Mode serveur uniquement : appel vers /api/chat (proxy côté serveur)
    const url = this.settings.proxyUrl;

    const body: any = {
      messages,
      temperature: 0.2,
    };
    if (tools.length > 0) { body.tools = tools; body.tool_choice = "auto"; }

    let lastErr: any = null;
    for (let attempt = 0; attempt < Math.max(1, this.settings.limits.maxRetriesPerAgent); attempt++) {
      try {
        this.checkLimits(0);
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        const resp = await fetch(url, {
          method: "POST",
          headers,
          body: JSON.stringify(body),
        });
        if (!resp.ok) {
          const txt = await resp.text().catch(() => "");
          let serverMsg = "";
          try { const j = JSON.parse(txt); serverMsg = j?.error?.message || ""; } catch { /* ignore */ }
          if (resp.status === 429) throw new Error(serverMsg || "Quota de requêtes atteint. Réessayez plus tard.");
          if (resp.status === 503) throw new Error(serverMsg || "Service IA non configuré côté serveur.");
          if (resp.status === 504) throw new Error(serverMsg || "Le fournisseur IA a mis trop de temps à répondre.");
          if (resp.status === 401 || resp.status === 403) throw new Error(serverMsg || "Accès refusé par le service IA.");
          throw new Error(serverMsg || `Erreur du service IA (${resp.status}).`);
        }
        return await resp.json();
      } catch (e: any) {
        lastErr = e;
        if (attempt >= this.settings.limits.maxRetriesPerAgent - 1) break;
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }
    }
    throw lastErr || new Error("Erreur IA inconnue");
  }
}

function detectDomain(q: string): "travail" | "famille" | "demarches" | "inconnu" {
  const s = q.toLowerCase();
  if (/(salaire|licenci|d[ée]mission|contrat|cong[ée]|employeur|travail|pr[ée]avis|heures? sup)/.test(s)) return "travail";
  if (/(mariage|divorce|succession|filiation|enfant|pension|famille)/.test(s)) return "famille";
  if (/(d[ée]marche|document|o[ùu] s'adresser|dossier|proc[ée]dure|administrat)/.test(s)) return "demarches";
  return "inconnu";
}

function localPeerAnswer(query: string): string {
  const q = query.toLowerCase();
  const lines: string[] = [];
  lines.push("Je suis agent-demarches (site pair Annuaire des démarches). Orientation générale (à confirmer auprès des autorités compétentes) :");
  if (/(salaire|impay)/.test(q)) {
    lines.push("\nDémarche possible (générale) :");
    lines.push("1. Rassembler les preuves : contrat, bulletins de paie, relevés, échanges écrits, calcul des sommes dues.");
    lines.push("2. Envoyer une réclamation écrite à l'employeur (date, faits, montant, demande de régularisation). Garder une copie.");
    lines.push("3. Si pas de solution, se renseigner auprès de l'inspection du travail territorialement compétente sur la procédure de saisine/conciliation.");
    lines.push("4. Si nécessaire, demander l'orientation d'un avocat, d'un défenseur syndical ou d'une structure d'aide juridique.");
    lines.push("\nDocuments potentiellement utiles : pièce d'identité, contrat, bulletins de paie, preuve de la relation de travail, courrier de réclamation, preuves des relances.");
    lines.push("Institution à confirmer : inspection du travail compétente selon le lieu de travail (compétence à vérifier).");
  } else if (/(licenci)/.test(q)) {
    lines.push("\nDémarche possible (générale) :");
    lines.push("1. Demander la notification écrite des motifs et tous les documents de fin de contrat.");
    lines.push("2. Conserver les preuves (contrat, courriers, attestations, bulletins).");
    lines.push("3. Vérifier les délais et recours auprès d'une source officielle ou d'un professionnel.");
    lines.push("\nDocuments potentiellement utiles : lettre de licenciement, contrat, certificats, bulletins de paie, échanges écrits.");
  } else {
    lines.push("\n- Précisez la nature de la démarche (emploi, famille, document administratif). ");
    lines.push("- Rassemblez les documents d'identité et les preuves liées à la situation.");
    lines.push("- Vérifiez l'autorité compétente auprès d'une source officielle avant tout déplacement.");
  }
  lines.push("\n⚠️ Cette réponse est une orientation générale. Les procédures et compétences doivent être confirmées auprès des autorités officielles togolaises compétentes.");
  lines.push("\n" + DISCLAIMER);
  return lines.join("\n");
}
