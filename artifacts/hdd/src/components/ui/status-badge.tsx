import { Badge } from "@/components/ui/badge";

const statusConfig: Record<string, { color: string, label?: string }> = {
  // RQ
  open: { color: "bg-blue-500/10 text-blue-500 border-blue-500/20" },
  in_progress: { color: "bg-amber-500/10 text-amber-500 border-amber-500/20", label: "In Progress" },
  answered: { color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" },
  blocked: { color: "bg-red-500/10 text-red-500 border-red-500/20" },
  
  // Hypothesis
  draft: { color: "bg-slate-500/10 text-slate-400 border-slate-500/20" },
  plausible: { color: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20" },
  validated: { color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" },
  weakened: { color: "bg-orange-500/10 text-orange-400 border-orange-500/20" },
  rejected: { color: "bg-red-500/10 text-red-500 border-red-500/20" },
  
  // Tasks/Gaps
  todo: { color: "bg-slate-500/10 text-slate-400 border-slate-500/20" },
  doing: { color: "bg-blue-500/10 text-blue-500 border-blue-500/20" },
  done: { color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" },
  assigned: { color: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20" },
  resolved: { color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" },
  closed: { color: "bg-slate-500/10 text-slate-500 border-slate-500/20" },

  // Sync
  synced: { color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" },
  drifted: { color: "bg-red-500/10 text-red-500 border-red-500/20" },
  patch_proposed: { color: "bg-purple-500/10 text-purple-400 border-purple-500/20", label: "Patch Proposed" },
  ignored: { color: "bg-slate-500/10 text-slate-400 border-slate-500/20" },
};

export function StatusBadge({ status, className = "" }: { status: string, className?: string }) {
  const config = statusConfig[status.toLowerCase()] || { color: "bg-muted text-muted-foreground border-border" };
  const label = config.label || status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  
  return (
    <Badge variant="outline" className={`font-mono text-[10px] tracking-wider uppercase px-2 py-0.5 rounded-sm ${config.color} ${className}`}>
      {label}
    </Badge>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const colors: Record<string, string> = {
    high: "text-red-400 bg-red-400/10",
    medium: "text-amber-400 bg-amber-400/10",
    low: "text-blue-400 bg-blue-400/10",
  };
  
  return (
    <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded ${colors[priority.toLowerCase()] || colors.low}`}>
      {priority}
    </span>
  );
}
