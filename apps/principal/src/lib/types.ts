export type VerificationStatus = "verified" | "to_verify" | "demo";

export interface LegalArticle {
  number: string;
  title?: string;
  text: string;
  keywords?: string[];
}

export interface LegalReference {
  id: string;
  title: string;
  jurisdiction: "Togo";
  source: string;
  source_note?: string;
  document_url?: string;
  related_sources?: { title: string; url: string }[];
  document_type: "law" | "code" | "decree" | "guide";
  publication_date: string | null;
  verification_date: string | null;
  verification_status: VerificationStatus;
  articles: LegalArticle[];
}

export interface Corpus {
  name: string;
  jurisdiction: string;
  description: string;
  last_updated: string;
  references: LegalReference[];
}

export interface SearchHit {
  reference_id: string;
  reference_title: string;
  source: string;
  verification_status: VerificationStatus;
  verification_date: string | null;
  article_number: string;
  article_title?: string;
  excerpt: string;
  score: number;
}

export type AgentId = "accueil" | "agent-travail" | "agent-famille" | "agent-demarches";

export interface AgentDef {
  id: AgentId;
  name: string;
  role: string;
  domains: string[];
  status: "active" | "planned" | "external";
  origin?: string;
}

export interface DelegationEvent {
  id: string;
  at: string;
  from: AgentId | "utilisateur" | "systeme";
  to: AgentId | "action" | "pair";
  label: string;
  detail?: string;
  status: "ok" | "pending" | "error" | "consent";
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  agent?: AgentId;
  content: string;
  sources?: SearchHit[];
  draft?: LetterDraft;
  timestamp: string;
}

export interface LetterDraft {
  kind: "salaire_impaye" | "demande_explication" | "demande_documents" | "reclamation_generale";
  title: string;
  body: string;
  disclaimer: string;
}

export interface ConsentRequest {
  peerName: string;
  peerOrigin: string;
  peerCapabilities: string[];
  purpose: string;
  dataToSend: string;
}

export interface RuntimeLimits {
  maxDepth: number;
  maxAgentCalls: number;
  maxDurationMs: number;
  maxRetriesPerAgent: number;
}

export interface ByokSettings {
  enabled: boolean;
  provider: "openai-compatible";
  baseUrl: string;
  model: string;
  apiKey: string;
  rememberKey: boolean;
}
