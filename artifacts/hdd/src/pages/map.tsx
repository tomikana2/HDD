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
  useListArtifactLinks,
  useCreateArtifactLink,
  useDeleteArtifactLink,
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
  Link2,
  Unlink,
  ArrowRight,
  Trash2,
} from "lucide-react";

// ─────────────────────────────────────────────────────────
// Constants & type mappings
// ─────────────────────────────────────────────────────────
const OBJ_TYPE: Record<string, string> = {
  rq: "research_question",
  hypothesis: "hypothesis",
  source: "source",
  gap: "gap",
  task: "task",
  review: "review",
};
const OBJ_TYPE_REV: Record<string, string> = Object.fromEntries(
  Object.entries(OBJ_TYPE).map(([k, v]) => [v, k])
);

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

// Link types per from→to pair
const LINK_TYPES_FOR: Record<string, { value: string; label: string }[]> = {
  "rq→hypothesis":   [{ value: "answers", label: "対応する（answers）" }, { value: "relates_to", label: "関連する（relates_to）" }],
  "hypothesis→gap":  [{ value: "resolves", label: "解決する（resolves）" }, { value: "invalidates", label: "無効化（invalidates）" }],
  "source→hypothesis": [{ value: "supports", label: "支持する（supports）" }, { value: "invalidates", label: "反論する（invalidates）" }, { value: "cites", label: "引用（cites）" }],
  "gap→task":        [{ value: "resolves", label: "解決する（resolves）" }, { value: "relates_to", label: "関連する（relates_to）" }],
  "hypothesis→review": [{ value: "comments_on", label: "レビュー対象（comments_on）" }],
};
const FALLBACK_LINK_TYPES = [
  { value: "relates_to", label: "関連する（relates_to）" },
  { value: "derived_from", label: "派生する（derived_from）" },
  { value: "supports", label: "支持する（supports）" },
  { value: "invalidates", label: "反論する（invalidates）" },
];

function getLinkTypes(fromType: string, toType: string) {
  return LINK_TYPES_FOR[`${fromType}→${toType}`] ?? FALLBACK_LINK_TYPES;
}

const EDGE_COLORS: Record<string, string> = {
  answers: "#3b82f6", supports: "#22c55e", invalidates: "#ef4444",
  resolves: "#22c55e", cites: "#6366f1", relates_to: "#94a3b8",
  derived_from: "#f59e0b", comments_on: "#a855f7", materializes: "#ec4899",
  organizes: "#14b8a6", requires_sync: "#f97316",
};
function edgeColor(linkType: string) { return EDGE_COLORS[linkType] ?? "#64748b"; }

// ─────────────────────────────────────────────────────────
// Layout constants
// ─────────────────────────────────────────────────────────
const H_GAP = 250;
const V_GAP = 200;
const LAYERS: Record<string, number> = { rq: 0, hypothesis: 1, source: 2, gap: 2, task: 3, review: 3 };
const LAYER_X_OFFSET: Record<string, number> = { source: -1.3, gap: 1.3, review: 0.9 };
function centerX(count: number, idx: number, offset = 0) {
  return (idx - (count - 1) / 2) * H_GAP + offset * H_GAP * 1.5;
}

// ─────────────────────────────────────────────────────────
// Custom Node
// ─────────────────────────────────────────────────────────
interface HddNodeData {
  nodeType: string; label: string; status: string; sub?: string | null;
  isRisk?: boolean; isAffected?: boolean; isDimmed?: boolean;
  isConnectSource?: boolean; connectMode?: boolean; rawId: number;
}

function HddNode({ data, selected }: { data: HddNodeData; selected: boolean }) {
  const meta = NODE_META[data.nodeType] ?? NODE_META.rq;
  const Icon = NodeIcons[meta.icon];
  const s = getS(data.status);
  let borderColor = s.border;
  let shadowColor = s.glow;

  if (data.isConnectSource) { borderColor = "#f59e0b"; shadowColor = "rgba(245,158,11,0.7)"; }
  else if (data.isRisk)     { borderColor = "#ef4444"; shadowColor = "rgba(239,68,68,0.5)"; }
  else if (data.isAffected) { borderColor = "#f97316"; shadowColor = "rgba(249,115,22,0.4)"; }

  return (
    <div style={{
      background: data.connectMode && !data.isConnectSource ? "#0a0a18" : s.bg,
      border: `${data.isConnectSource ? 2.5 : 1.5}px solid ${borderColor}`,
      boxShadow: selected
        ? `0 0 0 2px rgba(99,102,241,0.6), 0 0 20px ${shadowColor}`
        : data.isConnectSource
          ? `0 0 0 3px rgba(245,158,11,0.4), 0 0 30px ${shadowColor}`
          : `0 0 14px ${shadowColor}`,
      borderRadius: 10, padding: "10px 14px", minWidth: 165, maxWidth: 215,
      opacity: data.isDimmed ? 0.15 : 1,
      transition: "opacity 0.2s, box-shadow 0.2s, border-color 0.2s",
      cursor: data.connectMode ? "crosshair" : "pointer",
    }}>
      <Handle type="target" position={Position.Top}
        style={{ background: borderColor, width: 7, height: 7, border: "none", top: -4 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 5 }}>
        <div style={{ background: `${meta.accent}1a`, borderRadius: 5, padding: 4, display: "flex" }}>
          <Icon style={{ width: 13, height: 13, color: data.isConnectSource ? "#f59e0b" : meta.accent }} />
        </div>
        <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase" as const, letterSpacing: "0.09em", color: s.text, opacity: 0.65 }}>
          {data.isConnectSource ? "📌 接続元" : meta.label}
        </span>
        {(data.isRisk || data.isAffected) && !data.isConnectSource && (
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
// Graph builder — uses explicit links
// ─────────────────────────────────────────────────────────
function buildGraphData(
  rqs: any[], hypotheses: any[], sources: any[], gaps: any[], tasks: any[], reviews: any[],
  links: any[],
  connectSourceId: string | null,
  connectMode: boolean,
  highlightedId: string | null,
) {
  const nodes: Node[] = [];
  const edges: Edge[] = [];

  function addNode(id: string, nodeType: string, label: string, status: string, sub?: string, rawId = 0) {
    nodes.push({
      id, type: "hdd",
      data: {
        nodeType, label, status, sub: sub || null,
        isRisk: false, isAffected: false, isDimmed: false,
        isConnectSource: id === connectSourceId,
        connectMode,
        rawId,
      } as any,
      position: { x: 0, y: 0 },
    });
  }

  rqs       .forEach(r => addNode(`rq-${r.id}`,   "rq",         r.title,     r.status, r.priority,          r.id));
  hypotheses.forEach(h => addNode(`hyp-${h.id}`,  "hypothesis", h.statement, h.status, h.confidenceScore != null ? `${h.confidenceScore}%` : undefined, h.id));
  sources   .slice(0, 15).forEach(s => addNode(`src-${s.id}`,  "source",     s.title,  "open",   s.sourceType,       s.id));
  gaps      .forEach(g => addNode(`gap-${g.id}`,  "gap",        g.title,     g.status, g.severity,          g.id));
  tasks     .filter(t => t.status !== "done" && t.status !== "cancelled").forEach(t => addNode(`task-${t.id}`, "task", t.title, t.status, undefined, t.id));
  reviews   .filter(r => r.status === "pending" || r.status === "open").forEach(r => addNode(`rev-${r.id}`, "review", r.title || `Review #${r.id}`, r.status, undefined, r.id));

  // Build edges from explicit links
  const connectedToHighlighted = new Set<string>();
  const directEdges = new Set<string>();

  links.forEach(link => {
    const fromNodeType = OBJ_TYPE_REV[link.fromObjectType];
    const toNodeType   = OBJ_TYPE_REV[link.toObjectType];
    if (!fromNodeType || !toNodeType) return;

    const prefixMap: Record<string, string> = { rq: "rq", hypothesis: "hyp", source: "src", gap: "gap", task: "task", review: "rev" };
    const srcId = `${prefixMap[fromNodeType]}-${link.fromObjectId}`;
    const tgtId = `${prefixMap[toNodeType]}-${link.toObjectId}`;
    const color  = edgeColor(link.linkType);
    const eid    = `link-${link.id}`;

    edges.push({
      id: eid,
      source: srcId, target: tgtId,
      style: { stroke: color, strokeWidth: 2 },
      markerEnd: { type: MarkerType.ArrowClosed, color, width: 12, height: 12 },
      label: link.linkType.replace(/_/g, " "),
      labelStyle: { fill: color, fontSize: 9, fontWeight: 700 },
      labelBgStyle: { fill: "rgba(6,6,16,0.85)", fillOpacity: 1 },
      labelBgPadding: [4, 5] as [number, number],
      labelBgBorderRadius: 3,
      data: { linkId: link.id },
      animated: link.linkType === "supports" || link.linkType === "invalidates",
    });

    if (highlightedId && (srcId === highlightedId || tgtId === highlightedId)) {
      directEdges.add(eid);
      connectedToHighlighted.add(srcId);
      connectedToHighlighted.add(tgtId);
    }
  });

  // Layout
  const groups: Record<string, Node[]> = { rq: [], hypothesis: [], source: [], gap: [], task: [], review: [] };
  nodes.forEach(n => { const t = (n.data as any).nodeType; if (groups[t]) groups[t].push(n); });
  Object.entries(groups).forEach(([type, grp]) => {
    grp.forEach((n, i) => {
      n.position = { x: centerX(grp.length, i, LAYER_X_OFFSET[type] ?? 0), y: (LAYERS[type] ?? 0) * V_GAP };
    });
  });

  // Highlight dimming
  if (highlightedId) {
    nodes.forEach(n => { (n.data as any).isDimmed = !connectedToHighlighted.has(n.id) && n.id !== highlightedId; });
    edges.forEach(e => {
      e.style = { ...e.style, opacity: directEdges.has(e.id) ? 1 : 0.08, strokeWidth: directEdges.has(e.id) ? 2.5 : 2 };
    });
  }

  // Cascade risk
  const riskNodeIds = new Set<string>();
  nodes.forEach(n => { const d = n.data as any; if (RISK_STATUSES.has(d.status)) riskNodeIds.add(n.id); });
  const downstreamRisk = new Set<string>();
  edges.forEach(e => { if (riskNodeIds.has(e.source)) downstreamRisk.add(e.target); });
  nodes.forEach(n => {
    const d = n.data as any;
    if (riskNodeIds.has(n.id))         d.isRisk = true;
    else if (downstreamRisk.has(n.id)) d.isAffected = true;
  });

  return { nodes, edges };
}

// ─────────────────────────────────────────────────────────
// UI helpers
// ─────────────────────────────────────────────────────────
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: "block", fontSize: 10, fontWeight: 700, textTransform: "uppercase" as const, letterSpacing: "0.09em", color: "#64748b", marginBottom: 4 }}>{label}</label>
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

function Btn({ onClick, children, variant = "primary", disabled = false, style }: {
  onClick: () => void; children: React.ReactNode; variant?: "primary" | "secondary" | "danger" | "connect";
  disabled?: boolean; style?: React.CSSProperties;
}) {
  const bg = variant === "primary" ? "#4f46e5"
    : variant === "danger"   ? "rgba(220,38,38,0.15)"
    : variant === "connect"  ? "#b45309"
    : "rgba(255,255,255,0.06)";
  const textColor = variant === "secondary" ? "#94a3b8" : variant === "danger" ? "#fca5a5" : "#fff";
  const border = variant === "danger" ? "1px solid rgba(220,38,38,0.3)" : "none";
  return (
    <button onClick={onClick} disabled={disabled} style={{
      display: "flex", alignItems: "center", gap: 5, padding: "7px 14px",
      background: bg, color: textColor, border, borderRadius: 6,
      fontSize: 12, fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer",
      opacity: disabled ? 0.5 : 1, whiteSpace: "nowrap" as const, ...style,
    }}>{children}</button>
  );
}

// ─────────────────────────────────────────────────────────
// Link Type Picker Modal
// ─────────────────────────────────────────────────────────
function LinkTypePicker({
  fromNode, toNode, projectId,
  onConfirm, onCancel,
}: {
  fromNode: { id: string; nodeType: string; label: string; rawId: number };
  toNode:   { id: string; nodeType: string; label: string; rawId: number };
  projectId: number;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const linkTypes = getLinkTypes(fromNode.nodeType, toNode.nodeType);
  const [selected, setSelected] = useState(linkTypes[0]?.value ?? "relates_to");
  const [saving, setSaving] = useState(false);
  const createLink = useCreateArtifactLink();

  const confirm = async () => {
    setSaving(true);
    try {
      await createLink.mutateAsync({
        projectId,
        data: {
          fromObjectType: OBJ_TYPE[fromNode.nodeType],
          fromObjectId: fromNode.rawId,
          linkType: selected as any,
          toObjectType: OBJ_TYPE[toNode.nodeType],
          toObjectId: toNode.rawId,
        },
      });
      onConfirm();
    } catch (e) { console.error(e); setSaving(false); }
  };

  const fromMeta = NODE_META[fromNode.nodeType] ?? NODE_META.rq;
  const toMeta   = NODE_META[toNode.nodeType] ?? NODE_META.rq;
  const color = edgeColor(selected);

  return (
    <div style={{
      position: "absolute", inset: 0, zIndex: 50,
      display: "flex", alignItems: "center", justifyContent: "center",
      background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)",
    }}>
      <div style={{
        background: "#08080f", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 16,
        padding: 28, width: 440, boxShadow: "0 20px 80px rgba(0,0,0,0.8)",
      }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, color: "#f1f5f9", marginBottom: 6 }}>
          接続タイプを選択
        </h3>
        <p style={{ fontSize: 11, color: "#64748b", marginBottom: 24 }}>
          2つのオブジェクト間の関係を定義します
        </p>

        {/* Node pair preview */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 22, padding: "12px 14px", background: "rgba(255,255,255,0.04)", borderRadius: 10 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase" as const, color: fromMeta.accent, marginBottom: 2 }}>{fromMeta.label}</p>
            <p style={{ fontSize: 12, color: "#e2e8f0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const }}>{fromNode.label}</p>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, flexShrink: 0 }}>
            <ArrowRight style={{ width: 16, height: 16, color }} />
            <span style={{ fontSize: 9, fontWeight: 700, color, textTransform: "uppercase" as const }}>{selected.replace(/_/g, " ")}</span>
          </div>
          <div style={{ flex: 1, minWidth: 0, textAlign: "right" as const }}>
            <p style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase" as const, color: toMeta.accent, marginBottom: 2 }}>{toMeta.label}</p>
            <p style={{ fontSize: 12, color: "#e2e8f0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const }}>{toNode.label}</p>
          </div>
        </div>

        {/* Link type options */}
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 22 }}>
          {linkTypes.map(lt => (
            <button key={lt.value} onClick={() => setSelected(lt.value)} style={{
              display: "flex", alignItems: "center", gap: 10, padding: "10px 14px",
              background: selected === lt.value ? `${edgeColor(lt.value)}15` : "rgba(255,255,255,0.03)",
              border: `1.5px solid ${selected === lt.value ? edgeColor(lt.value) : "rgba(255,255,255,0.07)"}`,
              borderRadius: 8, cursor: "pointer", textAlign: "left" as const,
            }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: edgeColor(lt.value), flexShrink: 0 }} />
              <span style={{ fontSize: 13, color: selected === lt.value ? "#f1f5f9" : "#94a3b8", fontWeight: selected === lt.value ? 600 : 400 }}>
                {lt.label}
              </span>
              {selected === lt.value && <span style={{ marginLeft: "auto", fontSize: 10, color: edgeColor(lt.value) }}>✓ 選択中</span>}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <Btn onClick={confirm} disabled={saving} style={{ flex: 1, justifyContent: "center" }}>
            <Link2 style={{ width: 13, height: 13 }} />
            {saving ? "作成中..." : "接続を作成"}
          </Btn>
          <Btn onClick={onCancel} variant="secondary">キャンセル</Btn>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Edge action bar (shown when edge is clicked)
// ─────────────────────────────────────────────────────────
function EdgeActionBar({
  edge, projectId, onClose, onDeleted,
}: {
  edge: Edge & { data?: { linkId?: number } };
  projectId: number;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [deleting, setDeleting] = useState(false);
  const deleteLink = useDeleteArtifactLink();
  const linkId = edge.data?.linkId as number | undefined;

  const del = async () => {
    if (!linkId) return;
    setDeleting(true);
    try {
      await deleteLink.mutateAsync({ projectId, linkId });
      onDeleted();
    } catch (e) { console.error(e); setDeleting(false); }
  };

  const color = (edge.style?.stroke as string) ?? "#64748b";

  return (
    <div style={{
      position: "absolute", bottom: 80, left: "50%", transform: "translateX(-50%)",
      zIndex: 30, background: "rgba(8,8,18,0.96)", border: `1px solid ${color}40`,
      borderRadius: 12, padding: "14px 18px", backdropFilter: "blur(14px)",
      boxShadow: `0 8px 40px rgba(0,0,0,0.6)`,
      display: "flex", alignItems: "center", gap: 14,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{ width: 24, height: 2, background: color, borderRadius: 1 }} />
        <span style={{ fontSize: 11, fontWeight: 700, color, textTransform: "uppercase" as const }}>
          {String(edge.label ?? "").replace(/_/g, " ")}
        </span>
        <div style={{ width: 24, height: 2, background: color, borderRadius: 1 }} />
      </div>
      <span style={{ fontSize: 11, color: "#475569" }}>接続を選択中</span>
      <Btn onClick={del} variant="danger" disabled={deleting}>
        <Trash2 style={{ width: 12, height: 12 }} />
        {deleting ? "削除中..." : "接続を削除"}
      </Btn>
      <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#475569", padding: 2, lineHeight: 0 }}>
        <X style={{ width: 14, height: 14 }} />
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Edit Panel
// ─────────────────────────────────────────────────────────
function EditPanel({
  node, projectId, onClose, invalidate,
}: {
  node: Node; projectId: number; onClose: () => void; invalidate: (type: string) => void;
}) {
  const d = node.data as HddNodeData;
  const { nodeType, rawId } = d;
  const [form, setForm] = useState<Record<string, any>>({
    title: d.label ?? "", statement: d.label ?? "",
    status: d.status ?? "open", priority: "",
    description: "", answerSummary: "", confidenceScore: "", rationale: "",
    severity: d.sub ?? "", url: "", summary: "",
  });
  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }));

  const updateRQ   = useUpdateResearchQuestion();
  const updateHyp  = useUpdateHypothesis();
  const updateGap  = useUpdateGap();
  const updateTask = useUpdateTask();
  const [saving, setSaving] = useState(false);
  const [saved,  setSaved]  = useState(false);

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
      setSaved(true); setTimeout(() => setSaved(false), 2000);
    } catch (e) { console.error(e); } finally { setSaving(false); }
  };

  const meta = NODE_META[nodeType] ?? NODE_META.rq;
  const Icon = NodeIcons[meta.icon];

  return (
    <div style={{
      position: "absolute", top: 16, right: 16, bottom: 16, zIndex: 20,
      width: 310, background: "rgba(6,6,16,0.97)", border: "1px solid rgba(255,255,255,0.1)",
      borderRadius: 14, display: "flex", flexDirection: "column",
      backdropFilter: "blur(16px)", overflow: "hidden",
      boxShadow: "0 8px 60px rgba(0,0,0,0.6)",
    }}>
      <div style={{ padding: "16px 18px 14px", borderBottom: "1px solid rgba(255,255,255,0.07)", display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
        <div style={{ background: `${meta.accent}1a`, borderRadius: 7, padding: 6 }}>
          <Icon style={{ width: 16, height: 16, color: meta.accent }} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase" as const, letterSpacing: "0.1em", color: "#64748b", marginBottom: 2 }}>{meta.label}を編集</p>
          <p style={{ fontSize: 11, color: "#94a3b8", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const }}>{form.title || form.statement}</p>
        </div>
        <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#475569", padding: 4, lineHeight: 0 }}>
          <X style={{ width: 15, height: 15 }} />
        </button>
      </div>
      <div style={{ flex: 1, overflowY: "auto" as const, padding: "16px 18px" }}>
        {nodeType === "rq" && (<>
          <Field label="タイトル"><input value={form.title} onChange={e => set("title", e.target.value)} style={inputStyle} /></Field>
          <Field label="ステータス"><select value={form.status} onChange={e => set("status", e.target.value)} style={selectStyle}><option value="open">Open</option><option value="in_progress">In Progress</option><option value="answered">Answered</option><option value="blocked">Blocked</option></select></Field>
          <Field label="優先度"><select value={form.priority} onChange={e => set("priority", e.target.value)} style={selectStyle}><option value="">—</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></Field>
          <Field label="説明"><textarea rows={3} value={form.description} onChange={e => set("description", e.target.value)} style={inputStyle} /></Field>
          <Field label="回答サマリー"><textarea rows={3} value={form.answerSummary} onChange={e => set("answerSummary", e.target.value)} style={inputStyle} /></Field>
        </>)}
        {nodeType === "hypothesis" && (<>
          <Field label="仮説ステートメント"><textarea rows={3} value={form.statement} onChange={e => set("statement", e.target.value)} style={inputStyle} /></Field>
          <Field label="ステータス"><select value={form.status} onChange={e => set("status", e.target.value)} style={selectStyle}><option value="draft">Draft</option><option value="plausible">Plausible</option><option value="validated">Validated</option><option value="weakened">Weakened</option><option value="rejected">Rejected</option></select></Field>
          <Field label="信頼度 (0–100)"><input type="number" min={0} max={100} value={form.confidenceScore} onChange={e => set("confidenceScore", e.target.value)} style={inputStyle} /></Field>
          <Field label="根拠"><textarea rows={3} value={form.rationale} onChange={e => set("rationale", e.target.value)} style={inputStyle} /></Field>
        </>)}
        {nodeType === "gap" && (<>
          <Field label="タイトル"><input value={form.title} onChange={e => set("title", e.target.value)} style={inputStyle} /></Field>
          <Field label="ステータス"><select value={form.status} onChange={e => set("status", e.target.value)} style={selectStyle}><option value="open">Open</option><option value="in_progress">In Progress</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></Field>
          <Field label="深刻度"><select value={form.severity} onChange={e => set("severity", e.target.value)} style={selectStyle}><option value="">—</option><option value="critical">Critical</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></Field>
        </>)}
        {nodeType === "task" && (<>
          <Field label="タイトル"><input value={form.title} onChange={e => set("title", e.target.value)} style={inputStyle} /></Field>
          <Field label="ステータス"><select value={form.status} onChange={e => set("status", e.target.value)} style={selectStyle}><option value="todo">To Do</option><option value="doing">Doing</option><option value="done">Done</option></select></Field>
        </>)}
        {(nodeType === "source" || nodeType === "review") && (
          <div style={{ textAlign: "center", padding: "32px 0", color: "#475569" }}>
            <p style={{ fontSize: 13, marginBottom: 8 }}>{meta.emoji}</p>
            <p style={{ fontSize: 12 }}>専用ページで管理してください。</p>
          </div>
        )}
      </div>
      {nodeType !== "source" && nodeType !== "review" && (
        <div style={{ padding: "12px 18px", borderTop: "1px solid rgba(255,255,255,0.07)", display: "flex", gap: 8, flexShrink: 0 }}>
          <Btn onClick={save} disabled={saving}><Save style={{ width: 13, height: 13 }} />{saved ? "保存済み ✓" : saving ? "保存中..." : "保存"}</Btn>
          <Btn onClick={onClose} variant="secondary">閉じる</Btn>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Create Panel
// ─────────────────────────────────────────────────────────
function CreatePanel({ nodeType, projectId, onClose, invalidate }: {
  nodeType: string; projectId: number; onClose: () => void; invalidate: (type: string) => void;
}) {
  const meta = NODE_META[nodeType] ?? NODE_META.rq;
  const Icon = NodeIcons[meta.icon];
  const createRQ   = useCreateResearchQuestion();
  const createHyp  = useCreateHypothesis();
  const createSrc  = useCreateSource();
  const createGap  = useCreateGap();
  const createTask = useCreateTask();
  const [form, setForm] = useState<Record<string, any>>({ title: "", statement: "", status: "draft", priority: "medium", gapType: "evidence", severity: "medium", taskType: "research", sourceType: "url", url: "", description: "", bulkUrls: "" });
  const [bulkMode, setBulkMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }));

  const submit = async () => {
    setSaving(true);
    try {
      if (nodeType === "rq")         { await createRQ.mutateAsync({ projectId, data: { title: form.title, priority: form.priority, description: form.description || null } }); invalidate("rq"); }
      else if (nodeType === "hypothesis") { await createHyp.mutateAsync({ projectId, data: { statement: form.statement, status: form.status, priority: form.priority } }); invalidate("hypothesis"); }
      else if (nodeType === "source") {
        if (bulkMode) {
          for (const url of form.bulkUrls.split("\n").map((u: string) => u.trim()).filter(Boolean)) {
            await createSrc.mutateAsync({ projectId, data: { sourceType: "url", title: url, url } });
          }
        } else {
          await createSrc.mutateAsync({ projectId, data: { sourceType: form.sourceType, title: form.title, url: form.url || null, description: form.description || null } });
        }
        invalidate("source");
      }
      else if (nodeType === "gap")   { await createGap.mutateAsync({ projectId, data: { title: form.title, gapType: form.gapType, severity: form.severity } }); invalidate("gap"); }
      else if (nodeType === "task")  { await createTask.mutateAsync({ projectId, data: { title: form.title, taskType: form.taskType } }); invalidate("task"); }
      setDone(true); setForm(f => ({ ...f, title: "", statement: "", url: "", description: "", bulkUrls: "" }));
      setTimeout(() => setDone(false), 2000);
    } catch (e) { console.error(e); } finally { setSaving(false); }
  };

  return (
    <div style={{
      position: "absolute", top: 16, right: 16, bottom: 16, zIndex: 20,
      width: 310, background: "rgba(6,6,16,0.97)", border: "1px solid rgba(255,255,255,0.1)",
      borderRadius: 14, display: "flex", flexDirection: "column",
      backdropFilter: "blur(16px)", overflow: "hidden",
      boxShadow: "0 8px 60px rgba(0,0,0,0.6)",
    }}>
      <div style={{ padding: "16px 18px 14px", borderBottom: "1px solid rgba(255,255,255,0.07)", display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
        <div style={{ background: `${meta.accent}1a`, borderRadius: 7, padding: 6 }}><Icon style={{ width: 16, height: 16, color: meta.accent }} /></div>
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase" as const, letterSpacing: "0.1em", color: "#64748b", marginBottom: 2 }}>{meta.label}</p>
          <p style={{ fontSize: 13, fontWeight: 700, color: "#f1f5f9" }}>{nodeType === "source" ? "ソース取り込み" : "新規作成"}</p>
        </div>
        <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#475569", padding: 4, lineHeight: 0 }}><X style={{ width: 15, height: 15 }} /></button>
      </div>
      <div style={{ flex: 1, overflowY: "auto" as const, padding: "16px 18px" }}>
        {nodeType === "rq" && (<>
          <Field label="リサーチクエスチョン"><input placeholder="例：市場参入で最も重要な課題は？" value={form.title} onChange={e => set("title", e.target.value)} style={inputStyle} /></Field>
          <Field label="優先度"><select value={form.priority} onChange={e => set("priority", e.target.value)} style={selectStyle}><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></Field>
          <Field label="説明"><textarea rows={3} placeholder="背景・文脈..." value={form.description} onChange={e => set("description", e.target.value)} style={inputStyle} /></Field>
        </>)}
        {nodeType === "hypothesis" && (<>
          <Field label="仮説ステートメント"><textarea rows={3} placeholder="例：WTPは月額5万円以上" value={form.statement} onChange={e => set("statement", e.target.value)} style={inputStyle} /></Field>
          <Field label="初期ステータス"><select value={form.status} onChange={e => set("status", e.target.value)} style={selectStyle}><option value="draft">Draft</option><option value="plausible">Plausible</option></select></Field>
          <Field label="優先度"><select value={form.priority} onChange={e => set("priority", e.target.value)} style={selectStyle}><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></Field>
        </>)}
        {nodeType === "source" && (<>
          <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
            <button onClick={() => setBulkMode(false)} style={{ flex: 1, padding: "7px 0", fontSize: 11, fontWeight: 600, background: !bulkMode ? "#4f46e5" : "rgba(255,255,255,0.05)", color: !bulkMode ? "#fff" : "#64748b", border: "1px solid " + (!bulkMode ? "#4f46e5" : "rgba(255,255,255,0.08)"), borderRadius: 6, cursor: "pointer" }}>単体</button>
            <button onClick={() => setBulkMode(true)}  style={{ flex: 1, padding: "7px 0", fontSize: 11, fontWeight: 600, background: bulkMode ? "#4f46e5" : "rgba(255,255,255,0.05)", color: bulkMode ? "#fff" : "#64748b", border: "1px solid " + (bulkMode ? "#4f46e5" : "rgba(255,255,255,0.08)"), borderRadius: 6, cursor: "pointer" }}><Upload style={{ width: 11, height: 11, display: "inline", marginRight: 3 }} />一括URL</button>
          </div>
          {!bulkMode ? (<>
            <Field label="タイプ"><select value={form.sourceType} onChange={e => set("sourceType", e.target.value)} style={selectStyle}><option value="url">URL/Web</option><option value="pdf">PDF</option><option value="transcript">トランスクリプト</option><option value="note">ノート</option><option value="other">その他</option></select></Field>
            <Field label="タイトル"><input placeholder="ソース名" value={form.title} onChange={e => set("title", e.target.value)} style={inputStyle} /></Field>
            <Field label="URL"><input placeholder="https://..." value={form.url} onChange={e => set("url", e.target.value)} style={inputStyle} /></Field>
          </>) : (<>
            <p style={{ fontSize: 11, color: "#64748b", marginBottom: 8, lineHeight: 1.6 }}>URLを1行1つで入力。一括登録します。</p>
            <Field label="URLs">
              <textarea rows={8} placeholder={"https://example.com/1\nhttps://example.com/2"} value={form.bulkUrls} onChange={e => set("bulkUrls", e.target.value)} style={{ ...inputStyle, fontFamily: "monospace" }} />
            </Field>
            <p style={{ fontSize: 10, color: "#374151" }}>{form.bulkUrls.split("\n").filter((u: string) => u.trim()).length} 件検出</p>
          </>)}
        </>)}
        {nodeType === "gap" && (<>
          <Field label="ギャップタイトル"><input placeholder="例：競合価格データ不足" value={form.title} onChange={e => set("title", e.target.value)} style={inputStyle} /></Field>
          <Field label="タイプ"><select value={form.gapType} onChange={e => set("gapType", e.target.value)} style={selectStyle}><option value="evidence">Evidence</option><option value="analysis">Analysis</option><option value="interview">Interview</option><option value="data">Data</option><option value="other">Other</option></select></Field>
          <Field label="深刻度"><select value={form.severity} onChange={e => set("severity", e.target.value)} style={selectStyle}><option value="critical">Critical</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></Field>
        </>)}
        {nodeType === "task" && (<>
          <Field label="タスクタイトル"><input placeholder="例：市場規模データ収集" value={form.title} onChange={e => set("title", e.target.value)} style={inputStyle} /></Field>
          <Field label="タスクタイプ"><select value={form.taskType} onChange={e => set("taskType", e.target.value)} style={selectStyle}><option value="research">Research</option><option value="analysis">Analysis</option><option value="interview">Interview</option><option value="revision">Revision</option><option value="other">Other</option></select></Field>
        </>)}
        {nodeType === "review" && (
          <div style={{ textAlign: "center", padding: "32px 0", color: "#475569" }}>
            <p style={{ fontSize: 28, marginBottom: 12 }}>💬</p>
            <p style={{ fontSize: 12, lineHeight: 1.7 }}>Reviewは専用ページで作成してください。</p>
          </div>
        )}
      </div>
      {nodeType !== "review" && (
        <div style={{ padding: "12px 18px", borderTop: "1px solid rgba(255,255,255,0.07)", display: "flex", gap: 8, flexShrink: 0 }}>
          <Btn onClick={submit} disabled={saving} style={{ flex: 1, justifyContent: "center" }}><Plus style={{ width: 13, height: 13 }} />{done ? "追加済み ✓" : saving ? "処理中..." : "追加"}</Btn>
          <Btn onClick={onClose} variant="secondary">閉じる</Btn>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Stats Bar
// ─────────────────────────────────────────────────────────
function StatsBar({ rqs, hypotheses, sources, gaps, tasks, links }: any) {
  const stats = [
    { label: "Open RQs",   value: rqs.filter((r: any) => r.status !== "answered").length, color: "#3b82f6" },
    { label: "Hypotheses", value: hypotheses.length, color: "#818cf8" },
    { label: "Sources",    value: sources.length, color: "#6366f1" },
    { label: "Gaps",       value: gaps.filter((g: any) => g.status !== "resolved").length, color: "#ef4444" },
    { label: "接続数",      value: links.length, color: "#22c55e" },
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
// Legend
// ─────────────────────────────────────────────────────────
function Legend({ onTypeClick }: { onTypeClick: (type: string) => void }) {
  return (
    <div style={{
      position: "absolute", bottom: 80, left: 16, zIndex: 10,
      background: "rgba(8,8,18,0.92)", border: "1px solid rgba(255,255,255,0.08)",
      borderRadius: 10, padding: "12px 14px", backdropFilter: "blur(10px)",
    }}>
      <p style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase" as const, letterSpacing: "0.12em", color: "#64748b", marginBottom: 8 }}>ノードタイプ（クリックで追加）</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {Object.entries(NODE_META).map(([type, { icon, label, accent }]) => {
          const Icon = NodeIcons[icon];
          return (
            <button key={type} onClick={() => onTypeClick(type)} style={{ display: "flex", alignItems: "center", gap: 8, background: "transparent", border: "none", cursor: "pointer", padding: "3px 6px", borderRadius: 5 }}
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
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Connect Mode Toolbar (top-right float)
// ─────────────────────────────────────────────────────────
function ConnectToolbar({ active, onToggle, hint }: { active: boolean; onToggle: () => void; hint?: string }) {
  return (
    <div style={{
      position: "absolute", top: 16, right: 16, zIndex: 15,
      display: "flex", alignItems: "center", gap: 10,
    }}>
      {active && hint && (
        <div style={{
          background: "rgba(180,83,9,0.15)", border: "1px solid rgba(245,158,11,0.35)",
          borderRadius: 8, padding: "8px 14px", color: "#fcd34d", fontSize: 12, fontWeight: 600,
        }}>
          {hint}
        </div>
      )}
      <button onClick={onToggle} style={{
        display: "flex", alignItems: "center", gap: 8, padding: "9px 16px",
        background: active ? "#b45309" : "rgba(8,8,18,0.92)",
        border: active ? "1.5px solid #f59e0b" : "1px solid rgba(255,255,255,0.1)",
        borderRadius: 10, cursor: "pointer",
        color: active ? "#fef3c7" : "#94a3b8", fontWeight: 700, fontSize: 12,
        backdropFilter: "blur(10px)",
        boxShadow: active ? "0 0 20px rgba(245,158,11,0.3)" : "none",
      }}>
        {active ? <Unlink style={{ width: 14, height: 14 }} /> : <Link2 style={{ width: 14, height: 14 }} />}
        {active ? "接続モード解除" : "接続モード"}
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────
interface ConnectSource {
  id: string; nodeType: string; label: string; rawId: number;
}

export default function MapPage() {
  const { projectId } = useAppState();
  const qc = useQueryClient();
  const pid = projectId!;
  const opts = { query: { enabled: !!projectId } };

  const { data: rqs        = [] } = useListResearchQuestions(pid, opts);
  const { data: hypotheses = [] } = useListHypotheses(pid, opts);
  const { data: sources    = [] } = useListSources(pid, opts);
  const { data: gaps       = [] } = useListGaps(pid, opts);
  const { data: tasks      = [] } = useListTasks(pid, opts);
  const { data: reviews    = [] } = useListReviews(pid, opts);
  const { data: links      = [] } = useListArtifactLinks(pid, {}, opts);

  const [connectMode,   setConnectMode]   = useState(false);
  const [connectSource, setConnectSource] = useState<ConnectSource | null>(null);
  const [linkTypePicker, setLinkTypePicker] = useState<{ from: ConnectSource; to: ConnectSource } | null>(null);
  const [editNode,      setEditNode]      = useState<Node | null>(null);
  const [createType,    setCreateType]    = useState<string | null>(null);
  const [selectedEdge,  setSelectedEdge]  = useState<Edge | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const invalidate = useCallback((type: string) => {
    const keys: Record<string, string> = {
      rq: "research-questions", hypothesis: "hypotheses", source: "sources",
      gap: "gaps", task: "tasks", review: "reviews", link: "links",
    };
    const key = keys[type];
    if (key) qc.invalidateQueries({ queryKey: [`/api/projects/${pid}/${key}`] });
  }, [qc, pid]);

  const invalidateLinks = useCallback(() => {
    qc.invalidateQueries({ queryKey: [`/api/projects/${pid}/links`] });
  }, [qc, pid]);

  const { nodes, edges } = useMemo(
    () => buildGraphData(rqs, hypotheses, sources, gaps, tasks, reviews, links, connectSource?.id ?? null, connectMode, highlightedId),
    [rqs, hypotheses, sources, gaps, tasks, reviews, links, connectSource, connectMode, highlightedId]
  );

  const onNodeClick = useCallback((_: any, node: Node) => {
    const d = node.data as HddNodeData;
    const clicked: ConnectSource = { id: node.id, nodeType: d.nodeType, label: d.label, rawId: d.rawId };

    if (connectMode) {
      if (!connectSource) {
        setConnectSource(clicked);
      } else if (connectSource.id === node.id) {
        setConnectSource(null);
      } else {
        setLinkTypePicker({ from: connectSource, to: clicked });
        setConnectSource(null);
      }
      return;
    }

    setSelectedEdge(null);
    if (highlightedId === node.id) {
      setHighlightedId(null); setEditNode(null);
    } else {
      setHighlightedId(node.id); setEditNode(node); setCreateType(null);
    }
  }, [connectMode, connectSource, highlightedId]);

  const onEdgeClick = useCallback((_: any, edge: Edge) => {
    if (connectMode) return;
    setSelectedEdge(prev => prev?.id === edge.id ? null : edge);
    setEditNode(null); setHighlightedId(null);
  }, [connectMode]);

  const onPaneClick = useCallback(() => {
    setHighlightedId(null); setEditNode(null); setCreateType(null);
    setSelectedEdge(null);
    if (connectMode) setConnectSource(null);
  }, [connectMode]);

  const toggleConnectMode = useCallback(() => {
    setConnectMode(p => !p);
    setConnectSource(null); setEditNode(null); setCreateType(null);
    setHighlightedId(null); setSelectedEdge(null);
  }, []);

  const closePanel = useCallback(() => {
    setEditNode(null); setCreateType(null); setHighlightedId(null);
  }, []);

  const connectHint = connectSource
    ? `📌 "${connectSource.label.slice(0, 20)}${connectSource.label.length > 20 ? "…" : ""}" → 接続先ノードをクリック`
    : "接続元ノードをクリックしてください";

  if (!projectId) {
    return (
      <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#475569", background: "#080812" }}>
        プロジェクトを選択してください
      </div>
    );
  }

  return (
    <div style={{ width: "100%", height: "100%", position: "relative", background: "#080812" }}>
      <StatsBar rqs={rqs} hypotheses={hypotheses} sources={sources} gaps={gaps} tasks={tasks} links={links} />
      <ConnectToolbar active={connectMode} onToggle={toggleConnectMode} hint={connectMode ? connectHint : undefined} />

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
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
        <Controls style={{ background: "rgba(8,8,18,0.92)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, bottom: 16, left: 16 }} />
        <MiniMap
          nodeColor={(n: Node) => {
            const d = n.data as any;
            if (d.isConnectSource) return "#f59e0b";
            if (d.isRisk) return "#ef4444";
            if (d.isAffected) return "#f97316";
            return getS(d.status).border;
          }}
          style={{ background: "rgba(8,8,18,0.92)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8 }}
          maskColor="rgba(0,0,0,0.55)"
        />
      </ReactFlow>

      <Legend onTypeClick={type => { setCreateType(type); setEditNode(null); setHighlightedId(null); }} />

      {/* Right panel */}
      {editNode && !connectMode && (
        <EditPanel key={editNode.id} node={editNode} projectId={pid} onClose={closePanel} invalidate={invalidate} />
      )}
      {createType && !connectMode && (
        <CreatePanel key={createType} nodeType={createType} projectId={pid} onClose={closePanel} invalidate={invalidate} />
      )}

      {/* Edge action bar */}
      {selectedEdge && (
        <EdgeActionBar
          edge={selectedEdge}
          projectId={pid}
          onClose={() => setSelectedEdge(null)}
          onDeleted={() => { setSelectedEdge(null); invalidateLinks(); }}
        />
      )}

      {/* Link type picker modal */}
      {linkTypePicker && (
        <LinkTypePicker
          fromNode={linkTypePicker.from}
          toNode={linkTypePicker.to}
          projectId={pid}
          onConfirm={() => { setLinkTypePicker(null); invalidateLinks(); }}
          onCancel={() => { setLinkTypePicker(null); }}
        />
      )}

      {nodes.length === 0 && !connectMode && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
          <p style={{ fontSize: 40, marginBottom: 12 }}>🗺️</p>
          <p style={{ fontSize: 15, fontWeight: 600, color: "#475569", marginBottom: 6 }}>データがありません</p>
          <p style={{ fontSize: 12, color: "#374151" }}>左下のレジェンドから各タイプを追加できます。</p>
        </div>
      )}

      {/* No links hint when there are nodes but no links */}
      {nodes.length > 1 && links.length === 0 && !connectMode && (
        <div style={{
          position: "absolute", bottom: 16, left: "50%", transform: "translateX(-50%)",
          zIndex: 10, background: "rgba(8,8,18,0.92)", border: "1px solid rgba(245,158,11,0.25)",
          borderRadius: 10, padding: "10px 18px", backdropFilter: "blur(10px)",
          color: "#fcd34d", fontSize: 12, fontWeight: 500,
          display: "flex", alignItems: "center", gap: 8, pointerEvents: "none",
        }}>
          <Link2 style={{ width: 13, height: 13 }} />
          右上の「接続モード」でノード間を繋げましょう
        </div>
      )}
    </div>
  );
}
