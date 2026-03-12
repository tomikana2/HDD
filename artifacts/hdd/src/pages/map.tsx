import { useCallback, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAppState } from "@/hooks/use-app-state";
import {
  useListResearchQuestions,
  useListHypotheses,
  useListSources,
  useListGaps,
  useListTasks,
  useListReviews,
  useUpdateResearchQuestion,
  useCreateResearchQuestion,
  useUpdateHypothesis,
  useCreateHypothesis,
  useCreateSource,
  useUpdateGap,
  useCreateGap,
  useUpdateTask,
  useCreateTask,
} from "@workspace/api-client-react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  type Node,
  type Edge,
  Handle,
  Position,
  MarkerType,
  BackgroundVariant,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  HelpCircle,
  Lightbulb,
  Database,
  Target,
  CheckCircle2,
  MessageSquare,
  AlertTriangle,
  X,
  Plus,
  Save,
  Upload,
  ChevronRight,
} from "lucide-react";

// ─────────────────────────────────────────────────────────
// Styling utilities
// ─────────────────────────────────────────────────────────
const STATUS_COLORS: Record<string, { bg: string; border: string; text: string; glow: string }> = {
  open:        { bg: "#0f2040", border: "#3b82f6", text: "#93c5fd", glow: "rgba(59,130,246,0.3)" },
  in_progress: { bg: "#2d1f00", border: "#f59e0b", text: "#fcd34d", glow: "rgba(245,158,11,0.3)" },
  answered:    { bg: "#052e16", border: "#22c55e", text: "#86efac", glow: "rgba(34,197,94,0.3)" },
  blocked:     { bg: "#3b0d0d", border: "#ef4444", text: "#fca5a5", glow: "rgba(239,68,68,0.35)" },
  draft:       { bg: "#13131f", border: "#6366f1", text: "#a5b4fc", glow: "rgba(99,102,241,0.25)" },
  plausible:   { bg: "#131830", border: "#818cf8", text: "#c7d2fe", glow: "rgba(129,140,248,0.3)" },
  validated:   { bg: "#052e16", border: "#22c55e", text: "#86efac", glow: "rgba(34,197,94,0.3)" },
  weakened:    { bg: "#2d0e02", border: "#f97316", text: "#fdba74", glow: "rgba(249,115,22,0.3)" },
  rejected:    { bg: "#3b0d0d", border: "#ef4444", text: "#fca5a5", glow: "rgba(239,68,68,0.35)" },
  todo:        { bg: "#111118", border: "#52525b", text: "#a1a1aa", glow: "rgba(82,82,91,0.2)" },
  doing:       { bg: "#0f2040", border: "#3b82f6", text: "#93c5fd", glow: "rgba(59,130,246,0.3)" },
  done:        { bg: "#052e16", border: "#22c55e", text: "#86efac", glow: "rgba(34,197,94,0.3)" },
  resolved:    { bg: "#052e16", border: "#22c55e", text: "#86efac", glow: "rgba(34,197,94,0.3)" },
  pending:     { bg: "#2d1f00", border: "#f59e0b", text: "#fcd34d", glow: "rgba(245,158,11,0.3)" },
  approved:    { bg: "#052e16", border: "#22c55e", text: "#86efac", glow: "rgba(34,197,94,0.3)" },
  critical:    { bg: "#3b0d0d", border: "#ef4444", text: "#fca5a5", glow: "rgba(239,68,68,0.35)" },
  high:        { bg: "#2d0e02", border: "#f97316", text: "#fdba74", glow: "rgba(249,115,22,0.3)" },
  medium:      { bg: "#2d1f00", border: "#f59e0b", text: "#fcd34d", glow: "rgba(245,158,11,0.3)" },
  low:         { bg: "#111118", border: "#52525b", text: "#a1a1aa", glow: "rgba(82,82,91,0.2)" },
};
const DEFAULT_S = { bg: "#111118", border: "#4b5563", text: "#9ca3af", glow: "rgba(75,85,99,0.2)" };
function getS(key: string) { return STATUS_COLORS[key] ?? DEFAULT_S; }
const RISK_STATUSES = new Set(["blocked", "rejected", "weakened"]);

const NODE_META: Record<string, { icon: string; label: string; accent: string; emoji: string }> = {
  rq:         { icon: "HelpCircle",    label: "Research Question", accent: "#3b82f6", emoji: "❓" },
  hypothesis: { icon: "Lightbulb",     label: "Hypothesis",        accent: "#818cf8", emoji: "💡" },
  source:     { icon: "Database",      label: "Source",            accent: "#6366f1", emoji: "📂" },
  gap:        { icon: "Target",        label: "Gap",               accent: "#ef4444", emoji: "🎯" },
  task:       { icon: "CheckCircle2",  label: "Task",              accent: "#22c55e", emoji: "✅" },
  review:     { icon: "MessageSquare", label: "Review",            accent: "#a855f7", emoji: "💬" },
};
const NodeIcons: Record<string, React.ComponentType<any>> = {
  HelpCircle, Lightbulb, Database, Target, CheckCircle2, MessageSquare,
};

// ─────────────────────────────────────────────────────────
// Layout constants
// ─────────────────────────────────────────────────────────
const H_GAP = 240;
const V_GAP = 200;
const LAYERS: Record<string, number> = { rq: 0, hypothesis: 1, source: 2, gap: 2, task: 3, review: 3 };
const LAYER_X_OFFSET: Record<string, number> = { source: -1.2, gap: 1.2, review: 0.8 };
function centerX(count: number, idx: number, offset = 0): number {
  return (idx - (count - 1) / 2) * H_GAP + offset * H_GAP * 1.5;
}

// ─────────────────────────────────────────────────────────
// Custom Node
// ─────────────────────────────────────────────────────────
interface HddNodeData {
  nodeType: string; label: string; status: string; sub?: string | null;
  isRisk?: boolean; isAffected?: boolean; isDimmed?: boolean;
  rawId: number;
}

function HddNode({ data, selected }: { data: HddNodeData; selected: boolean }) {
  const meta = NODE_META[data.nodeType] ?? NODE_META.rq;
  const Icon = NodeIcons[meta.icon];
  const s = getS(data.status);
  let borderColor = s.border;
  let shadowColor = s.glow;
  if (data.isRisk)     { borderColor = "#ef4444"; shadowColor = "rgba(239,68,68,0.5)"; }
  else if (data.isAffected) { borderColor = "#f97316"; shadowColor = "rgba(249,115,22,0.4)"; }

  return (
    <div style={{
      background: s.bg, border: `1.5px solid ${borderColor}`,
      boxShadow: selected
        ? `0 0 0 2px rgba(99,102,241,0.6), 0 0 20px ${shadowColor}`
        : `0 0 14px ${shadowColor}`,
      borderRadius: 10, padding: "10px 14px", minWidth: 160, maxWidth: 215,
      opacity: data.isDimmed ? 0.18 : 1,
      transition: "opacity 0.2s, box-shadow 0.2s, border-color 0.2s",
      cursor: "pointer",
    }}>
      <Handle type="target" position={Position.Top}
        style={{ background: borderColor, width: 7, height: 7, border: "none", top: -4 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 5 }}>
        <div style={{ background: `${meta.accent}1a`, borderRadius: 5, padding: 4, display: "flex" }}>
          <Icon style={{ width: 13, height: 13, color: meta.accent }} />
        </div>
        <span style={{
          fontSize: 9, fontWeight: 700, textTransform: "uppercase" as const, letterSpacing: "0.09em",
          color: s.text, opacity: 0.65,
        }}>{meta.label}</span>
        {(data.isRisk || data.isAffected) && (
          <AlertTriangle style={{ width: 11, height: 11, color: data.isRisk ? "#ef4444" : "#f97316", marginLeft: "auto" }} />
        )}
      </div>
      <p style={{ fontSize: 12, fontWeight: 600, color: "#f1f5f9", lineHeight: 1.4, marginBottom: 6, wordBreak: "break-word" as const }}>
        {data.label}
      </p>
      {data.sub && <p style={{ fontSize: 10, color: "#94a3b8", lineHeight: 1.3, marginBottom: 5 }}>{data.sub}</p>}
      <span style={{
        display: "inline-block", fontSize: 9, fontWeight: 700, textTransform: "uppercase" as const,
        letterSpacing: "0.08em", color: s.text, background: `${borderColor}18`,
        border: `1px solid ${borderColor}35`, borderRadius: 4, padding: "2px 6px",
      }}>{(data.status || "").replace(/_/g, " ")}</span>
      <Handle type="source" position={Position.Bottom}
        style={{ background: borderColor, width: 7, height: 7, border: "none", bottom: -4 }} />
    </div>
  );
}

const nodeTypes = { hdd: HddNode };

// ─────────────────────────────────────────────────────────
// Graph builder
// ─────────────────────────────────────────────────────────
function buildGraphData(
  rqs: any[], hypotheses: any[], sources: any[], gaps: any[], tasks: any[], reviews: any[],
  highlightedId: string | null
) {
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  const connectedToHighlighted = new Set<string>();
  const directEdges = new Set<string>();

  function addNode(id: string, nodeType: string, label: string, status: string, sub?: string, rawId = 0) {
    nodes.push({
      id, type: "hdd",
      data: { nodeType, label, status, sub: sub || null, isRisk: false, isAffected: false, isDimmed: false, rawId } as any,
      position: { x: 0, y: 0 },
    });
  }

  function addEdge(srcId: string, tgtId: string, color: string, dashed = false) {
    const eid = `e-${srcId}-${tgtId}`;
    edges.push({
      id: eid, source: srcId, target: tgtId, animated: dashed,
      style: { stroke: color, strokeWidth: 1.5, ...(dashed ? { strokeDasharray: "5 4" } : {}) },
      markerEnd: { type: MarkerType.ArrowClosed, color, width: 12, height: 12 },
    });
    if (highlightedId && (srcId === highlightedId || tgtId === highlightedId)) {
      directEdges.add(eid);
      connectedToHighlighted.add(srcId);
      connectedToHighlighted.add(tgtId);
    }
  }

  const visRqs  = rqs.filter(r => r.status !== "answered");
  const visHyps = hypotheses.filter(h => h.status !== "rejected");
  const visGaps = gaps.filter(g => g.status !== "resolved" && g.status !== "closed");
  const visTasks = tasks.filter(t => t.status !== "done" && t.status !== "cancelled");
  const visSrcs  = sources.slice(0, 12);
  const visRevs  = reviews.filter(r => r.status === "pending" || r.status === "open");

  visRqs.forEach(r  => addNode(`rq-${r.id}`,   "rq",         r.title,                          r.status,       r.priority,                                r.id));
  visHyps.forEach(h => addNode(`hyp-${h.id}`,  "hypothesis", h.statement,                       h.status,       h.confidenceScore != null ? `${h.confidenceScore}% confidence` : undefined, h.id));
  visSrcs.forEach(s => addNode(`src-${s.id}`,  "source",     s.title,                           "open",         s.sourceType,                              s.id));
  visGaps.forEach(g => addNode(`gap-${g.id}`,  "gap",        g.title,                           g.status,       g.severity,                                g.id));
  visTasks.forEach(t => addNode(`task-${t.id}`, "task",      t.title,                           t.status,       undefined,                                 t.id));
  visRevs.forEach(r  => addNode(`rev-${r.id}`,  "review",    r.title || `Review #${r.id}`,      r.status,       undefined,                                 r.id));

  visRqs.forEach(rq => visHyps.forEach(h => addEdge(`rq-${rq.id}`, `hyp-${h.id}`, "#4f46e5")));
  visHyps.forEach(h => {
    visGaps.forEach(g  => addEdge(`hyp-${h.id}`, `gap-${g.id}`,  "#dc2626"));
    visSrcs.forEach(s  => addEdge(`src-${s.id}`,  `hyp-${h.id}`, "#7c3aed", true));
    visRevs.forEach(r  => addEdge(`hyp-${h.id}`, `rev-${r.id}`,  "#9333ea", true));
  });
  visTasks.forEach(t => {
    if (t.gapId) addEdge(`gap-${t.gapId}`, `task-${t.id}`, "#16a34a");
    else visGaps.forEach(g => addEdge(`gap-${g.id}`, `task-${t.id}`, "#16a34a"));
  });

  // Layout
  const groups: Record<string, Node[]> = { rq: [], hypothesis: [], source: [], gap: [], task: [], review: [] };
  nodes.forEach(n => { const t = (n.data as any).nodeType; if (groups[t]) groups[t].push(n); });
  Object.entries(groups).forEach(([type, grp]) => {
    const layer = LAYERS[type] ?? 0;
    const offset = LAYER_X_OFFSET[type] ?? 0;
    grp.forEach((n, i) => { n.position = { x: centerX(grp.length, i, offset), y: layer * V_GAP }; });
  });

  // Highlight dimming
  if (highlightedId) {
    nodes.forEach(n => { (n.data as any).isDimmed = !connectedToHighlighted.has(n.id) && n.id !== highlightedId; });
    edges.forEach(e => {
      e.style = { ...e.style, opacity: directEdges.has(e.id) ? 1 : 0.08, strokeWidth: directEdges.has(e.id) ? 2.5 : 1.5 };
    });
  }

  // Cascade risk
  const riskIds = new Set<string>();
  visHyps.filter(h => RISK_STATUSES.has(h.status)).forEach(h => riskIds.add(`hyp-${h.id}`));
  visRqs.filter(r  => RISK_STATUSES.has(r.status)).forEach(r  => riskIds.add(`rq-${r.id}`));
  visGaps.filter(g => RISK_STATUSES.has(g.status)).forEach(g  => riskIds.add(`gap-${g.id}`));
  const downstreamRisk = new Set<string>();
  edges.forEach(e => { if (riskIds.has(e.source)) downstreamRisk.add(e.target); });
  nodes.forEach(n => {
    const d = n.data as any;
    if (riskIds.has(n.id))     d.isRisk = true;
    else if (downstreamRisk.has(n.id)) d.isAffected = true;
  });

  return { nodes, edges };
}

// ─────────────────────────────────────────────────────────
// UI Helpers
// ─────────────────────────────────────────────────────────
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: "block", fontSize: 10, fontWeight: 700, textTransform: "uppercase" as const,
        letterSpacing: "0.09em", color: "#64748b", marginBottom: 4 }}>{label}</label>
      {children}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "7px 10px", fontSize: 12, color: "#e2e8f0",
  background: "#0c0c1a", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 6,
  outline: "none", resize: "vertical" as const, fontFamily: "inherit",
  boxSizing: "border-box" as const,
};

const selectStyle: React.CSSProperties = { ...inputStyle, resize: undefined };

function PanelBtn({
  onClick, children, variant = "primary", disabled = false,
}: { onClick: () => void; children: React.ReactNode; variant?: "primary" | "secondary" | "danger"; disabled?: boolean }) {
  const bg = variant === "primary" ? "#4f46e5"
    : variant === "danger" ? "#7f1d1d"
    : "rgba(255,255,255,0.06)";
  const textColor = variant === "secondary" ? "#94a3b8" : "#fff";
  return (
    <button onClick={onClick} disabled={disabled} style={{
      display: "flex", alignItems: "center", gap: 5, padding: "7px 14px",
      background: bg, color: textColor, border: "none", borderRadius: 6,
      fontSize: 12, fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer",
      opacity: disabled ? 0.5 : 1, whiteSpace: "nowrap" as const,
    }}>{children}</button>
  );
}

// ─────────────────────────────────────────────────────────
// Edit Panel — for a specific selected node
// ─────────────────────────────────────────────────────────
function EditPanel({
  nodeId, nodeType, rawId, data, projectId, onClose, invalidate,
}: {
  nodeId: string; nodeType: string; rawId: number; data: any;
  projectId: number; onClose: () => void; invalidate: (type: string) => void;
}) {
  const [form, setForm] = useState<Record<string, any>>({
    title: data.title ?? data.statement ?? data.label ?? "",
    statement: data.statement ?? data.label ?? "",
    status: data.status ?? "open",
    priority: data.priority ?? "",
    description: data.description ?? "",
    answerSummary: data.answerSummary ?? "",
    confidenceScore: data.confidenceScore ?? "",
    rationale: data.rationale ?? "",
    severity: data.severity ?? "",
    url: data.url ?? "",
    summary: data.summary ?? "",
  });
  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }));

  const updateRQ   = useUpdateResearchQuestion();
  const updateHyp  = useUpdateHypothesis();
  const updateGap  = useUpdateGap();
  const updateTask = useUpdateTask();

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      if (nodeType === "rq") {
        await updateRQ.mutateAsync({ projectId, rqId: rawId, data: {
          title: form.title, status: form.status, description: form.description || null,
          answerSummary: form.answerSummary || null, priority: form.priority || undefined,
        }});
        invalidate("rq");
      } else if (nodeType === "hypothesis") {
        await updateHyp.mutateAsync({ projectId, hypothesisId: rawId, data: {
          statement: form.statement, status: form.status,
          confidenceScore: form.confidenceScore ? Number(form.confidenceScore) : null,
          rationale: form.rationale || null,
        }});
        invalidate("hypothesis");
      } else if (nodeType === "gap") {
        await updateGap.mutateAsync({ projectId, gapId: rawId, data: {
          title: form.title, status: form.status, severity: form.severity || undefined,
        }});
        invalidate("gap");
      } else if (nodeType === "task") {
        await updateTask.mutateAsync({ projectId, taskId: rawId, data: {
          title: form.title, status: form.status,
        }});
        invalidate("task");
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const meta = NODE_META[nodeType] ?? NODE_META.rq;
  const Icon = NodeIcons[meta.icon];

  return (
    <div style={{
      position: "absolute", top: 16, right: 16, bottom: 16, zIndex: 20,
      width: 320, background: "rgba(6,6,16,0.97)", border: "1px solid rgba(255,255,255,0.1)",
      borderRadius: 14, display: "flex", flexDirection: "column",
      backdropFilter: "blur(16px)", overflow: "hidden",
      boxShadow: "0 8px 60px rgba(0,0,0,0.6)",
    }}>
      {/* Header */}
      <div style={{ padding: "16px 18px 14px", borderBottom: "1px solid rgba(255,255,255,0.07)", display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
        <div style={{ background: `${meta.accent}1a`, borderRadius: 7, padding: 6 }}>
          <Icon style={{ width: 16, height: 16, color: meta.accent }} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase" as const, letterSpacing: "0.1em", color: "#64748b", marginBottom: 2 }}>
            {meta.label} を編集
          </p>
          <p style={{ fontSize: 12, color: "#94a3b8", fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const }}>
            {form.title || form.statement}
          </p>
        </div>
        <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#475569", padding: 4, lineHeight: 0 }}>
          <X style={{ width: 15, height: 15 }} />
        </button>
      </div>

      {/* Body */}
      <div style={{ flex: 1, overflowY: "auto" as const, padding: "16px 18px" }}>
        {(nodeType === "rq") && (
          <>
            <Field label="タイトル">
              <input value={form.title} onChange={e => set("title", e.target.value)} style={inputStyle} />
            </Field>
            <Field label="ステータス">
              <select value={form.status} onChange={e => set("status", e.target.value)} style={selectStyle}>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="answered">Answered</option>
                <option value="blocked">Blocked</option>
              </select>
            </Field>
            <Field label="優先度">
              <select value={form.priority} onChange={e => set("priority", e.target.value)} style={selectStyle}>
                <option value="">—</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </Field>
            <Field label="説明">
              <textarea rows={3} value={form.description} onChange={e => set("description", e.target.value)} style={inputStyle} />
            </Field>
            <Field label="回答サマリー">
              <textarea rows={3} value={form.answerSummary} onChange={e => set("answerSummary", e.target.value)} style={inputStyle} />
            </Field>
          </>
        )}

        {(nodeType === "hypothesis") && (
          <>
            <Field label="仮説ステートメント">
              <textarea rows={3} value={form.statement} onChange={e => set("statement", e.target.value)} style={inputStyle} />
            </Field>
            <Field label="ステータス">
              <select value={form.status} onChange={e => set("status", e.target.value)} style={selectStyle}>
                <option value="draft">Draft</option>
                <option value="plausible">Plausible</option>
                <option value="validated">Validated</option>
                <option value="weakened">Weakened</option>
                <option value="rejected">Rejected</option>
              </select>
            </Field>
            <Field label="信頼度スコア (0–100)">
              <input type="number" min={0} max={100} value={form.confidenceScore} onChange={e => set("confidenceScore", e.target.value)} style={inputStyle} />
            </Field>
            <Field label="根拠">
              <textarea rows={3} value={form.rationale} onChange={e => set("rationale", e.target.value)} style={inputStyle} />
            </Field>
          </>
        )}

        {(nodeType === "gap") && (
          <>
            <Field label="タイトル">
              <input value={form.title} onChange={e => set("title", e.target.value)} style={inputStyle} />
            </Field>
            <Field label="ステータス">
              <select value={form.status} onChange={e => set("status", e.target.value)} style={selectStyle}>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </Field>
            <Field label="深刻度">
              <select value={form.severity} onChange={e => set("severity", e.target.value)} style={selectStyle}>
                <option value="">—</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </Field>
          </>
        )}

        {(nodeType === "task") && (
          <>
            <Field label="タイトル">
              <input value={form.title} onChange={e => set("title", e.target.value)} style={inputStyle} />
            </Field>
            <Field label="ステータス">
              <select value={form.status} onChange={e => set("status", e.target.value)} style={selectStyle}>
                <option value="todo">To Do</option>
                <option value="doing">Doing</option>
                <option value="done">Done</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </Field>
          </>
        )}

        {(nodeType === "source" || nodeType === "review") && (
          <div style={{ textAlign: "center", padding: "32px 0", color: "#475569" }}>
            <p style={{ fontSize: 13, marginBottom: 8 }}>{meta.emoji}</p>
            <p style={{ fontSize: 12 }}>このページではSourceとReviewは<br />専用ページで管理してください。</p>
          </div>
        )}
      </div>

      {/* Footer */}
      {nodeType !== "source" && nodeType !== "review" && (
        <div style={{ padding: "12px 18px", borderTop: "1px solid rgba(255,255,255,0.07)", display: "flex", gap: 8, flexShrink: 0 }}>
          <PanelBtn onClick={save} disabled={saving}>
            <Save style={{ width: 13, height: 13 }} />
            {saved ? "保存しました ✓" : saving ? "保存中..." : "保存"}
          </PanelBtn>
          <PanelBtn onClick={onClose} variant="secondary">キャンセル</PanelBtn>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Create / Bulk Panel — for node type action
// ─────────────────────────────────────────────────────────
function CreatePanel({
  nodeType, projectId, onClose, invalidate,
}: {
  nodeType: string; projectId: number; onClose: () => void; invalidate: (type: string) => void;
}) {
  const meta = NODE_META[nodeType] ?? NODE_META.rq;
  const Icon = NodeIcons[meta.icon];

  const createRQ   = useCreateResearchQuestion();
  const createHyp  = useCreateHypothesis();
  const createSrc  = useCreateSource();
  const createGap  = useCreateGap();
  const createTask = useCreateTask();

  const [form, setForm] = useState<Record<string, any>>({
    title: "", statement: "", status: "draft", priority: "medium",
    gapType: "evidence", severity: "medium", taskType: "research",
    sourceType: "url", url: "", description: "", bulkUrls: "",
  });
  const [bulkMode, setBulkMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }));

  const submit = async () => {
    setSaving(true);
    try {
      if (nodeType === "rq") {
        await createRQ.mutateAsync({ projectId, data: { title: form.title, priority: form.priority, description: form.description || null } });
        invalidate("rq");
      } else if (nodeType === "hypothesis") {
        await createHyp.mutateAsync({ projectId, data: { statement: form.statement, status: form.status, priority: form.priority } });
        invalidate("hypothesis");
      } else if (nodeType === "source") {
        if (bulkMode) {
          const urls = form.bulkUrls.split("\n").map((u: string) => u.trim()).filter(Boolean);
          for (const url of urls) {
            await createSrc.mutateAsync({ projectId, data: { sourceType: "url", title: url, url } });
          }
        } else {
          await createSrc.mutateAsync({ projectId, data: {
            sourceType: form.sourceType, title: form.title, url: form.url || null,
            description: form.description || null,
          }});
        }
        invalidate("source");
      } else if (nodeType === "gap") {
        await createGap.mutateAsync({ projectId, data: { title: form.title, gapType: form.gapType, severity: form.severity } });
        invalidate("gap");
      } else if (nodeType === "task") {
        await createTask.mutateAsync({ projectId, data: { title: form.title, taskType: form.taskType } });
        invalidate("task");
      }
      setDone(true);
      setForm(f => ({ ...f, title: "", statement: "", url: "", description: "", bulkUrls: "" }));
      setTimeout(() => setDone(false), 2000);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{
      position: "absolute", top: 16, right: 16, bottom: 16, zIndex: 20,
      width: 320, background: "rgba(6,6,16,0.97)", border: "1px solid rgba(255,255,255,0.1)",
      borderRadius: 14, display: "flex", flexDirection: "column",
      backdropFilter: "blur(16px)", overflow: "hidden",
      boxShadow: "0 8px 60px rgba(0,0,0,0.6)",
    }}>
      {/* Header */}
      <div style={{ padding: "16px 18px 14px", borderBottom: "1px solid rgba(255,255,255,0.07)", display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
        <div style={{ background: `${meta.accent}1a`, borderRadius: 7, padding: 6 }}>
          <Icon style={{ width: 16, height: 16, color: meta.accent }} />
        </div>
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase" as const, letterSpacing: "0.1em", color: "#64748b", marginBottom: 2 }}>
            {meta.label}
          </p>
          <p style={{ fontSize: 13, fontWeight: 700, color: "#f1f5f9" }}>
            {nodeType === "source" ? "ソース取り込み" : `新規作成`}
          </p>
        </div>
        <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#475569", padding: 4, lineHeight: 0 }}>
          <X style={{ width: 15, height: 15 }} />
        </button>
      </div>

      {/* Body */}
      <div style={{ flex: 1, overflowY: "auto" as const, padding: "16px 18px" }}>
        {nodeType === "rq" && (
          <>
            <Field label="リサーチクエスチョン">
              <input placeholder="例：市場参入で最も重要な課題は？" value={form.title} onChange={e => set("title", e.target.value)} style={inputStyle} />
            </Field>
            <Field label="優先度">
              <select value={form.priority} onChange={e => set("priority", e.target.value)} style={selectStyle}>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </Field>
            <Field label="説明">
              <textarea rows={3} placeholder="背景・文脈を記入..." value={form.description} onChange={e => set("description", e.target.value)} style={inputStyle} />
            </Field>
          </>
        )}

        {nodeType === "hypothesis" && (
          <>
            <Field label="仮説ステートメント">
              <textarea rows={3} placeholder="例：ターゲット市場のWTPは月額5万円以上である" value={form.statement} onChange={e => set("statement", e.target.value)} style={inputStyle} />
            </Field>
            <Field label="初期ステータス">
              <select value={form.status} onChange={e => set("status", e.target.value)} style={selectStyle}>
                <option value="draft">Draft</option>
                <option value="plausible">Plausible</option>
              </select>
            </Field>
            <Field label="優先度">
              <select value={form.priority} onChange={e => set("priority", e.target.value)} style={selectStyle}>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </Field>
          </>
        )}

        {nodeType === "source" && (
          <>
            {/* Toggle: single / bulk */}
            <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>
              <button onClick={() => setBulkMode(false)} style={{
                flex: 1, padding: "7px 0", fontSize: 11, fontWeight: 600,
                background: !bulkMode ? "#4f46e5" : "rgba(255,255,255,0.05)",
                color: !bulkMode ? "#fff" : "#64748b",
                border: "1px solid " + (!bulkMode ? "#4f46e5" : "rgba(255,255,255,0.08)"),
                borderRadius: 6, cursor: "pointer",
              }}>単体追加</button>
              <button onClick={() => setBulkMode(true)} style={{
                flex: 1, padding: "7px 0", fontSize: 11, fontWeight: 600,
                background: bulkMode ? "#4f46e5" : "rgba(255,255,255,0.05)",
                color: bulkMode ? "#fff" : "#64748b",
                border: "1px solid " + (bulkMode ? "#4f46e5" : "rgba(255,255,255,0.08)"),
                borderRadius: 6, cursor: "pointer",
              }}><Upload style={{ width: 11, height: 11, display: "inline", marginRight: 4 }} />一括URL取り込み</button>
            </div>

            {!bulkMode ? (
              <>
                <Field label="タイプ">
                  <select value={form.sourceType} onChange={e => set("sourceType", e.target.value)} style={selectStyle}>
                    <option value="url">URL / Web</option>
                    <option value="pdf">PDF</option>
                    <option value="transcript">トランスクリプト</option>
                    <option value="note">ノート</option>
                    <option value="spreadsheet">スプレッドシート</option>
                    <option value="other">その他</option>
                  </select>
                </Field>
                <Field label="タイトル">
                  <input placeholder="ソース名" value={form.title} onChange={e => set("title", e.target.value)} style={inputStyle} />
                </Field>
                <Field label="URL">
                  <input placeholder="https://..." value={form.url} onChange={e => set("url", e.target.value)} style={inputStyle} />
                </Field>
                <Field label="メモ">
                  <textarea rows={3} value={form.description} onChange={e => set("description", e.target.value)} style={inputStyle} />
                </Field>
              </>
            ) : (
              <>
                <p style={{ fontSize: 11, color: "#64748b", marginBottom: 10, lineHeight: 1.6 }}>
                  URLを1行に1つずつ入力してください。一括でSourceとして登録します。
                </p>
                <Field label="URLs（1行1URL）">
                  <textarea rows={10} placeholder={"https://example.com/report1\nhttps://example.com/report2\nhttps://..."} value={form.bulkUrls} onChange={e => set("bulkUrls", e.target.value)} style={{ ...inputStyle, fontFamily: "monospace" }} />
                </Field>
                <p style={{ fontSize: 10, color: "#374151" }}>
                  {form.bulkUrls.split("\n").filter((u: string) => u.trim()).length} 件のURLを検出
                </p>
              </>
            )}
          </>
        )}

        {nodeType === "gap" && (
          <>
            <Field label="ギャップタイトル">
              <input placeholder="例：競合他社の価格データが不足" value={form.title} onChange={e => set("title", e.target.value)} style={inputStyle} />
            </Field>
            <Field label="ギャップタイプ">
              <select value={form.gapType} onChange={e => set("gapType", e.target.value)} style={selectStyle}>
                <option value="evidence">Evidence</option>
                <option value="analysis">Analysis</option>
                <option value="interview">Interview</option>
                <option value="data">Data</option>
                <option value="other">Other</option>
              </select>
            </Field>
            <Field label="深刻度">
              <select value={form.severity} onChange={e => set("severity", e.target.value)} style={selectStyle}>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </Field>
          </>
        )}

        {nodeType === "task" && (
          <>
            <Field label="タスクタイトル">
              <input placeholder="例：市場規模データの収集" value={form.title} onChange={e => set("title", e.target.value)} style={inputStyle} />
            </Field>
            <Field label="タスクタイプ">
              <select value={form.taskType} onChange={e => set("taskType", e.target.value)} style={selectStyle}>
                <option value="research">Research</option>
                <option value="analysis">Analysis</option>
                <option value="interview">Interview</option>
                <option value="revision">Revision</option>
                <option value="other">Other</option>
              </select>
            </Field>
          </>
        )}

        {nodeType === "review" && (
          <div style={{ textAlign: "center", padding: "32px 0", color: "#475569" }}>
            <p style={{ fontSize: 28, marginBottom: 12 }}>💬</p>
            <p style={{ fontSize: 12, lineHeight: 1.7 }}>Reviewの作成は<br />専用の「Reviews」ページで行ってください。</p>
          </div>
        )}
      </div>

      {/* Footer */}
      {nodeType !== "review" && (
        <div style={{ padding: "12px 18px", borderTop: "1px solid rgba(255,255,255,0.07)", display: "flex", gap: 8, flexShrink: 0 }}>
          <PanelBtn onClick={submit} disabled={saving}>
            <Plus style={{ width: 13, height: 13 }} />
            {done ? "追加しました ✓" : saving ? "処理中..." : nodeType === "source" && bulkMode ? "一括追加" : "追加"}
          </PanelBtn>
          <PanelBtn onClick={onClose} variant="secondary">閉じる</PanelBtn>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Legend
// ─────────────────────────────────────────────────────────
function Legend({ onTypeClick }: { onTypeClick: (type: string) => void }) {
  return (
    <div style={{
      position: "absolute", bottom: 80, left: 16, zIndex: 10,
      background: "rgba(8,8,18,0.92)", border: "1px solid rgba(255,255,255,0.08)",
      borderRadius: 10, padding: "12px 14px", backdropFilter: "blur(10px)",
    }}>
      <p style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase" as const, letterSpacing: "0.12em", color: "#64748b", marginBottom: 8 }}>
        ノードタイプ（クリックで追加）
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {Object.entries(NODE_META).map(([type, { icon, label, accent, emoji }]) => {
          const Icon = NodeIcons[icon];
          return (
            <button key={type} onClick={() => onTypeClick(type)} style={{
              display: "flex", alignItems: "center", gap: 8, background: "transparent",
              border: "none", cursor: "pointer", padding: "3px 6px", borderRadius: 5,
              transition: "background 0.15s",
            }}
            onMouseEnter={e => (e.currentTarget.style.background = `${accent}18`)}
            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
            >
              <Icon style={{ width: 12, height: 12, color: accent }} />
              <span style={{ fontSize: 11, color: "#cbd5e1" }}>{label}</span>
              <ChevronRight style={{ width: 10, height: 10, color: "#475569", marginLeft: "auto" }} />
            </button>
          );
        })}
      </div>
      <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px solid rgba(255,255,255,0.07)" }}>
        <p style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase" as const, letterSpacing: "0.1em", color: "#64748b", marginBottom: 5 }}>カスケードリスク</p>
        {[
          { color: "#ef4444", label: "ブロック・棄却" },
          { color: "#f97316", label: "下流への影響" },
        ].map(({ color, label }) => (
          <div key={label} style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 3 }}>
            <div style={{ width: 10, height: 10, borderRadius: 2, background: `${color}18`, border: `1.5px solid ${color}` }} />
            <span style={{ fontSize: 10, color: "#94a3b8" }}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Stats Bar
// ─────────────────────────────────────────────────────────
function StatsBar({ rqs, hypotheses, sources, gaps, tasks, reviews }: any) {
  const stats = [
    { label: "Open RQs",     value: rqs.filter((r: any) => r.status !== "answered").length, color: "#3b82f6" },
    { label: "Hypotheses",   value: hypotheses.filter((h: any) => h.status !== "rejected").length, color: "#818cf8" },
    { label: "Sources",      value: sources.length, color: "#6366f1" },
    { label: "Open Gaps",    value: gaps.filter((g: any) => g.status !== "resolved").length, color: "#ef4444" },
    { label: "Active Tasks", value: tasks.filter((t: any) => t.status !== "done").length, color: "#22c55e" },
    { label: "Reviews",      value: reviews.filter((r: any) => r.status === "pending").length, color: "#a855f7" },
  ];
  return (
    <div style={{
      position: "absolute", top: 16, left: "50%", transform: "translateX(-50%)",
      zIndex: 10, background: "rgba(8,8,18,0.92)", border: "1px solid rgba(255,255,255,0.08)",
      borderRadius: 12, padding: "10px 20px", backdropFilter: "blur(10px)",
      display: "flex", gap: 24, alignItems: "center",
    }}>
      {stats.map(({ label, value, color }) => (
        <div key={label} style={{ textAlign: "center" }}>
          <p style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase" as const, letterSpacing: "0.1em", color: "#64748b", marginBottom: 2 }}>{label}</p>
          <p style={{ fontSize: 20, fontWeight: 800, color, lineHeight: 1 }}>{value}</p>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────
export default function MapPage() {
  const { projectId } = useAppState();
  const qc = useQueryClient();

  const [highlightedId, setHighlightedId]   = useState<string | null>(null);
  const [editNode,      setEditNode]         = useState<Node | null>(null);
  const [createType,    setCreateType]       = useState<string | null>(null);

  const pid = projectId!;
  const opts = { query: { enabled: !!projectId } };

  const { data: rqs        = [] } = useListResearchQuestions(pid, opts);
  const { data: hypotheses = [] } = useListHypotheses(pid, opts);
  const { data: sources    = [] } = useListSources(pid, opts);
  const { data: gaps       = [] } = useListGaps(pid, opts);
  const { data: tasks      = [] } = useListTasks(pid, opts);
  const { data: reviews    = [] } = useListReviews(pid, opts);

  const invalidate = useCallback((type: string) => {
    const keys: Record<string, string> = {
      rq: "research-questions", hypothesis: "hypotheses", source: "sources",
      gap: "gaps", task: "tasks", review: "reviews",
    };
    const key = keys[type];
    if (key) qc.invalidateQueries({ queryKey: [`/api/projects/${pid}/${key}`] });
  }, [qc, pid]);

  const { nodes, edges } = useMemo(
    () => buildGraphData(rqs, hypotheses, sources, gaps, tasks, reviews, highlightedId),
    [rqs, hypotheses, sources, gaps, tasks, reviews, highlightedId]
  );

  const onNodeClick = useCallback((_: any, node: Node) => {
    if (highlightedId === node.id) {
      setHighlightedId(null);
      setEditNode(null);
    } else {
      setHighlightedId(node.id);
      setEditNode(node);
      setCreateType(null);
    }
  }, [highlightedId]);

  const onPaneClick = useCallback(() => {
    setHighlightedId(null);
    setEditNode(null);
    setCreateType(null);
  }, []);

  const openCreatePanel = useCallback((type: string) => {
    setCreateType(type);
    setEditNode(null);
    setHighlightedId(null);
  }, []);

  const closePanel = useCallback(() => {
    setEditNode(null);
    setCreateType(null);
    setHighlightedId(null);
  }, []);

  if (!projectId) {
    return (
      <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#475569", background: "#080812" }}>
        プロジェクトを選択してください
      </div>
    );
  }

  const panelOpen = !!(editNode || createType);

  return (
    <div style={{ width: "100%", height: "100%", position: "relative", background: "#080812" }}>
      <StatsBar rqs={rqs} hypotheses={hypotheses} sources={sources} gaps={gaps} tasks={tasks} reviews={reviews} />

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.35 }}
        minZoom={0.2}
        maxZoom={2.5}
        proOptions={{ hideAttribution: true }}
        style={{ background: "#080812" }}
        nodesDraggable
        nodesConnectable={false}
        elementsSelectable
      >
        <Background color="#1a1a2e" variant={BackgroundVariant.Dots} gap={28} size={1.2} />
        <Controls style={{
          background: "rgba(8,8,18,0.92)", border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 8, bottom: 16, left: 16,
        }} />
        <MiniMap
          nodeColor={(n: Node) => {
            const d = n.data as any;
            if (d.isRisk) return "#ef4444";
            if (d.isAffected) return "#f97316";
            return getS(d.status).border;
          }}
          style={{
            background: "rgba(8,8,18,0.92)", border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 8,
          }}
          maskColor="rgba(0,0,0,0.55)"
        />
      </ReactFlow>

      <Legend onTypeClick={openCreatePanel} />

      {/* Right side panel */}
      {panelOpen && (
        <>
          {editNode && (
            <EditPanel
              key={editNode.id}
              nodeId={editNode.id}
              nodeType={(editNode.data as any).nodeType}
              rawId={(editNode.data as any).rawId}
              data={editNode.data as any}
              projectId={pid}
              onClose={closePanel}
              invalidate={invalidate}
            />
          )}
          {createType && (
            <CreatePanel
              key={createType}
              nodeType={createType}
              projectId={pid}
              onClose={closePanel}
              invalidate={invalidate}
            />
          )}
        </>
      )}

      {nodes.length === 0 && (
        <div style={{
          position: "absolute", inset: 0, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", pointerEvents: "none",
        }}>
          <p style={{ fontSize: 40, marginBottom: 12 }}>🗺️</p>
          <p style={{ fontSize: 15, fontWeight: 600, color: "#475569", marginBottom: 6 }}>データがありません</p>
          <p style={{ fontSize: 12, color: "#374151" }}>左下のレジェンドから各タイプをクリックしてデータを追加できます。</p>
        </div>
      )}
    </div>
  );
}
