import { AlertCircle, CheckCircle2, Clock3, FlaskConical } from "lucide-react";

type StatusKind = "verified" | "demo" | "to_verify" | "error" | "ok" | "pending";

const config: Record<StatusKind, { label: string; className: string; icon: typeof CheckCircle2 }> = {
  verified: { label: "Vérifié", className: "bg-status-ok-bg text-status-ok border-status-ok/20", icon: CheckCircle2 },
  ok: { label: "OK", className: "bg-status-ok-bg text-status-ok border-status-ok/20", icon: CheckCircle2 },
  demo: { label: "Démo fictif", className: "bg-status-demo-bg text-status-demo border-status-demo/20", icon: FlaskConical },
  to_verify: { label: "À vérifier", className: "bg-status-warn-bg text-status-warn border-status-warn/20", icon: Clock3 },
  pending: { label: "En attente", className: "bg-status-warn-bg text-status-warn border-status-warn/20", icon: Clock3 },
  error: { label: "Erreur", className: "bg-status-error-bg text-status-error border-status-error/20", icon: AlertCircle },
};

export function StatusBadge({ status, label, className }: { status: StatusKind; label?: string; className?: string }) {
  const c = config[status];
  const Icon = c.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium ${c.className} ${className ?? ""}`}>
      <Icon size={13} aria-hidden="true" />
      {label ?? c.label}
    </span>
  );
}
