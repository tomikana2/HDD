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
  useListOutlines,
  useGetOutline,
  useCreateOutline,
  useCreateOutlineBlock,
  useUpdateOutlineBlock,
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
  useListChangeLog,
  useCreateChangeLogEntry,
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
  HelpCircle, Lightbulb, Database, Target, CheckCircle2,
  MessageSquare, X, Plus, Save, ChevronRight,
  Link2, Unlink, ArrowRight, Trash2, AlignLeft, Clock, History,
} from "lucide-react";

// ─────────────────────────────────────────────────────────
// Muji palette — muted earth tones
// ─────────────────────────────────────────────────────────
const C = {
  bg:      "#f8f6f3",
  white:   "#ffffff",
  border:  "#e4dfd8",
  text:    "#2d2924",
  muted:   "#8b837a",
  subtle:  "#f3f0eb",
  // status
  blue:    "#7a9bb8",
  green:   "#7a9e80",
  amber:   "#b89c5a",
  red:     "#b87878",
  lavender:"#9898b8",
  slate:   "#88a0b8",
  mauve:   "#a888b0",
  warm:    "#b0a898",
};

const STATUS: Record<string, { border: string; dot: string; label: string }> = {
  open:        { border: C.blue,    dot: C.blue,    label: "Open" },
  in_progress: { border: C.amber,   dot: C.amber,   label: "In Progress" },
  answered:    { border: C.green,   dot: C.green,   label: "Answered" },
  blocked:     { border: C.red,     dot: C.red,     label: "Blocked" },
  draft:       { border: C.lavender,dot: C.lavender,label: "Draft" },
  plausible:   { border: C.slate,   dot: C.slate,   label: "Plausible" },
  validated:   { border: C.green,   dot: C.green,   label: "Validated" },
  weakened:    { border: C.amber,   dot: C.amber,   label: "Weakened" },
  rejected:    { border: C.red,     dot: C.red,     label: "Rejected" },
  todo:        { border: C.warm,    dot: C.warm,    label: "To Do" },
  doing:       { border: C.blue,    dot: C.blue,    label: "Doing" },
  done:        { border: C.green,   dot: C.green,   label: "Done" },
  resolved:    { border: C.green,   dot: C.green,   label: "Resolved" },
  pending:     { border: C.amber,   dot: C.amber,   label: "Pending" },
  approved:    { border: C.green,   dot: C.green,   label: "Approved" },
};
const DEFAULT_STATUS = { border: C.border, dot: C.warm, label: "—" };
function getStatus(s: string) { return STATUS[s] ?? DEFAULT_STATUS; }
const RISK_STATUSES = new Set(["blocked", "rejected", "weakened"]);

const NODE_META: Record<string, { Icon: React.ComponentType<any>; label: string; accent: string }> = {
  rq:         { Icon: HelpCircle,    label: "Research Q.",  accent: C.blue },
  hypothesis: { Icon: Lightbulb,     label: "Hypothesis",   accent: C.lavender },
  outline:    { Icon: AlignLeft,     label: "Outline",      accent: C.warm },
  source:     { Icon: Database,      label: "Source",       accent: C.slate },
  gap:        { Icon: Target,        label: "Gap",          accent: C.red },
  task:       { Icon: CheckCircle2,  label: "Task",         accent: C.green },
  review:     { Icon: MessageSquare, label: "Review",       accent: C.mauve },
};

// Edge colors — earth tones, muted
const EDGE_COLORS: Record<string, string> = {
  answers:      C.blue,
  supports:     C.green,
  invalidates:  C.red,
  resolves:     C.green,
  cites:        C.lavender,
  relates_to:   C.warm,
  derived_from: C.amber,
  comments_on:  C.mauve,
  materializes: C.blue,
  organizes:    C.green,
  requires_sync:C.red,
};
function edgeColor(t: string) { return EDGE_COLORS[t] ?? C.warm; }

// Object type mapping
const OBJ_TYPE: Record<string, string> = {
  rq: "research_question", hypothesis: "hypothesis", source: "source",
  gap: "gap", task: "task", review: "review", outline: "outline_block",
};
const OBJ_TYPE_REV: Record<string, string> = Object.fromEntries(
  Object.entries(OBJ_TYPE).map(([k, v]) => [v, k])
);
const ID_PREFIX: Record<string, string> = {
  rq: "rq", hypothesis: "hyp", source: "src", gap: "gap", task: "task", review: "rev", outline: "ol",
};

const LINK_TYPES_FOR: Record<string, { value: string; label: string }[]> = {
  "rq→hypothesis":      [{ value: "answers",     label: "answers（対応する）" },  { value: "relates_to",    label: "relates_to（関連）" }],
  "hypothesis→outline": [{ value: "materializes",label: "materializes（構造化）"}, { value: "relates_to",    label: "relates_to（関連）" }],
  "hypothesis→gap":     [{ value: "resolves",    label: "resolves（解決）" },    { value: "invalidates",   label: "invalidates（反論）" }],
  "outline→gap":        [{ value: "relates_to",  label: "relates_to（関連）" },  { value: "resolves",      label: "resolves（解決）" }],
  "gap→task":           [{ value: "resolves",    label: "resolves（解決）" },    { value: "relates_to",    label: "relates_to（関連）" }],
  "source→rq":          [{ value: "relates_to",  label: "relates_to（関連）" },  { value: "supports",      label: "supports（支持）" }],
  "source→hypothesis":  [{ value: "supports",    label: "supports（支持）" },    { value: "invalidates",   label: "invalidates（反論）" }, { value: "cites", label: "cites（引用）" }],
  "source→gap":         [{ value: "relates_to",  label: "relates_to（関連）" },  { value: "supports",      label: "supports（支持）" }],
  "hypothesis→review":  [{ value: "comments_on", label: "comments_on（レビュー）"}],
  "outline→review":     [{ value: "comments_on", label: "comments_on（レビュー）"}],
};
const FALLBACK_LINKS = [
  { value: "relates_to",   label: "relates_to（関連）" },
  { value: "derived_from", label: "derived_from（派生）" },
  { value: "supports",     label: "supports（支持）" },
  { value: "invalidates",  label: "invalidates（反論）" },
];
function getLinkTypes(from: string, to: string) {
  return LINK_TYPES_FOR[`${from}→${to}`] ?? FALLBACK_LINKS;
}

// ─────────────────────────────────────────────────────────
// Layout
// ─────────────────────────────────────────────────────────
// Vertical spacing between main-column layers
const V_GAP = 210;
// Horizontal spacing between sibling nodes in the same layer
const H_GAP = 250;

// Main column layer order (top → bottom)
const MAIN_LAYERS: Record<string, number> = {
  rq:         0,
  hypothesis: 1,
  outline:    2,
  gap:        3,
  task:       4,
};

// x-center of the main column (sibling nodes fan out symmetrically)
function mainCX(count: number, i: number) {
  return (i - (count - 1) / 2) * H_GAP;
}

// Source nodes live on the right side, spanning layers 0–3 vertically
const SOURCE_X  = 4.5 * H_GAP;     // far right
const REVIEW_X  = SOURCE_X;
const REVIEW_Y0 = 4.5 * V_GAP;    // below task layer

// ─────────────────────────────────────────────────────────
// Node component
// ─────────────────────────────────────────────────────────
interface HddNodeData {
  nodeType: string; label: string; status: string; sub?: string | null;
  isRisk?: boolean; isAffected?: boolean; isDimmed?: boolean;
  isConnectSource?: boolean; connectMode?: boolean; rawId: number;
}

function HddNode({ data, selected }: { data: HddNodeData; selected: boolean }) {
  const meta  = NODE_META[data.nodeType] ?? NODE_META.rq;
  const { Icon } = meta;
  const st    = getStatus(data.status);

  const borderColor = data.isConnectSource
    ? C.amber
    : data.isRisk
      ? C.red
      : data.isAffected
        ? C.amber
        : st.border;

  const shadow = selected
    ? "0 0 0 2px rgba(44,40,36,0.12), 0 2px 8px rgba(44,40,36,0.08)"
    : "0 1px 3px rgba(44,40,36,0.07)";

  return (
    <div style={{
      background: C.white,
      border: `1px solid ${data.isConnectSource ? C.amber : borderColor}`,
      borderLeft: `3px solid ${borderColor}`,
      borderStyle: data.isConnectSource ? "dashed" : "solid",
      boxShadow: shadow,
      borderRadius: 3,
      padding: "9px 13px 9px 11px",
      minWidth: 155, maxWidth: 210,
      opacity: data.isDimmed ? 0.18 : 1,
      transition: "opacity 0.18s",
      cursor: data.connectMode ? "crosshair" : "pointer",
      fontFamily: "'Inter','Noto Sans JP',sans-serif",
    }}>
      <Handle type="target" position={Position.Top}
        style={{ background: borderColor, width: 6, height: 6, border: "none", top: -3 }} />

      {/* Type label */}
      <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 5 }}>
        <Icon style={{ width: 10, height: 10, color: meta.accent, flexShrink: 0 }} />
        <span style={{ fontSize: 8.5, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.1em", color: C.muted }}>
          {data.isConnectSource ? "接続元" : meta.label}
        </span>
        {data.isRisk && (
          <span style={{ marginLeft: "auto", fontSize: 8.5, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.08em", color: C.red }}>要確認</span>
        )}
        {data.isAffected && !data.isRisk && (
          <span style={{ marginLeft: "auto", fontSize: 8.5, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.08em", color: C.amber }}>影響あり</span>
        )}
      </div>

      {/* Label */}
      <p style={{ fontSize: 12, fontWeight: 500, color: C.text, lineHeight: 1.45, marginBottom: 6, wordBreak: "break-word" }}>
        {data.label}
      </p>

      {/* Sub */}
      {data.sub && (
        <p style={{ fontSize: 10, color: C.muted, lineHeight: 1.4, marginBottom: 5 }}>
          {data.sub}
        </p>
      )}

      {/* Status */}
      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
        <div style={{ width: 5, height: 5, borderRadius: "50%", background: st.dot, flexShrink: 0 }} />
        <span style={{ fontSize: 9.5, color: C.muted, letterSpacing: "0.02em" }}>
          {st.label}
        </span>
      </div>

      <Handle type="source" position={Position.Bottom}
        style={{ background: borderColor, width: 6, height: 6, border: "none", bottom: -3 }} />
    </div>
  );
}

const nodeTypes = { hdd: HddNode };

// ─────────────────────────────────────────────────────────
// Graph builder
// ─────────────────────────────────────────────────────────
function buildGraph(
  rqs: any[], hyps: any[], srcs: any[], gaps: any[], tasks: any[],
  revs: any[], outlineBlocks: any[], outlineId: number | null,
  links: any[], connectSourceId: string | null, connectMode: boolean, highlightId: string | null,
) {
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  const connectedTo = new Set<string>();
  const directEdges = new Set<string>();

  function makeNode(id: string, nodeType: string, label: string, status: string, sub?: string, rawId = 0, extra: any = {}) {
    nodes.push({
      id, type: "hdd",
      data: { nodeType, label, status, sub: sub ?? null, isRisk: false, isAffected: false, isDimmed: false, isConnectSource: id === connectSourceId, connectMode, rawId, ...extra } as any,
      position: { x: 0, y: 0 },
    });
  }

  // Main column nodes
  rqs.forEach(r => makeNode(`rq-${r.id}`,  "rq",         r.title,     r.status,   r.priority, r.id));
  hyps.forEach(h => makeNode(`hyp-${h.id}`, "hypothesis", h.statement, h.status,   h.confidenceScore != null ? `${h.confidenceScore}%` : undefined, h.id));
  outlineBlocks.forEach(b => makeNode(`ol-${b.id}`,  "outline",    b.heading || `Section ${b.id}`, b.status ?? "draft", b.keyMessage ?? undefined, b.id, { outlineId }));
  gaps.forEach(g => makeNode(`gap-${g.id}`, "gap",        g.title,     g.status,   g.severity, g.id));
  tasks.filter(t => t.status !== "done" && t.status !== "cancelled").forEach(t => makeNode(`task-${t.id}`, "task", t.title, t.status, undefined, t.id));

  // Side nodes (source right, review bottom-right)
  srcs.slice(0, 14).forEach(s => makeNode(`src-${s.id}`, "source", s.title, "open", s.sourceType, s.id));
  revs.filter(r => r.status === "pending" || r.status === "open").forEach(r => makeNode(`rev-${r.id}`, "review", r.title || `Review #${r.id}`, r.status, undefined, r.id));

  // ── Explicit link edges ──
  links.forEach(link => {
    const fromType = OBJ_TYPE_REV[link.fromObjectType];
    const toType   = OBJ_TYPE_REV[link.toObjectType];
    if (!fromType || !toType) return;
    const srcId = `${ID_PREFIX[fromType]}-${link.fromObjectId}`;
    const tgtId = `${ID_PREFIX[toType]}-${link.toObjectId}`;
    const color  = edgeColor(link.linkType);
    const eid    = `link-${link.id}`;

    edges.push({
      id: eid, source: srcId, target: tgtId,
      style: { stroke: color, strokeWidth: 1.5 },
      markerEnd: { type: MarkerType.ArrowClosed, color, width: 10, height: 10 },
      label: link.linkType.replace(/_/g, " "),
      labelStyle: { fill: C.muted, fontSize: 8.5, fontWeight: 400, fontFamily: "'Inter','Noto Sans JP',sans-serif" },
      labelBgStyle: { fill: "rgba(255,255,255,0.92)", fillOpacity: 1 },
      labelBgPadding: [4, 5] as [number, number],
      labelBgBorderRadius: 2,
      data: { linkId: link.id },
    });

    if (highlightId && (srcId === highlightId || tgtId === highlightId)) {
      directEdges.add(eid);
      connectedTo.add(srcId);
      connectedTo.add(tgtId);
    }
  });

  // ── Layout ──
  // Group main-column nodes by type
  const mainGroups: Record<string, Node[]> = {};
  Object.keys(MAIN_LAYERS).forEach(t => { mainGroups[t] = []; });

  const srcNodes:  Node[] = [];
  const revNodes:  Node[] = [];

  nodes.forEach(n => {
    const t = (n.data as any).nodeType as string;
    if (t in MAIN_LAYERS) mainGroups[t].push(n);
    else if (t === "source") srcNodes.push(n);
    else if (t === "review") revNodes.push(n);
  });

  // Main column: centered, each layer at its y position
  Object.entries(mainGroups).forEach(([type, grp]) => {
    const y = MAIN_LAYERS[type] * V_GAP;
    grp.forEach((n, i) => { n.position = { x: mainCX(grp.length, i), y }; });
  });

  // Source nodes: right side, spanning layers 0–3
  const srcSpanY = 3 * V_GAP;
  const srcCount = srcNodes.length;
  srcNodes.forEach((n, i) => {
    const y = srcCount <= 1 ? srcSpanY / 2 : (i / (srcCount - 1)) * srcSpanY;
    n.position = { x: SOURCE_X, y };
  });

  // Review nodes: bottom right, stacked
  revNodes.forEach((n, i) => { n.position = { x: REVIEW_X, y: REVIEW_Y0 + i * 140 }; });

  // ── Highlight / dimming ──
  if (highlightId) {
    nodes.forEach(n => { (n.data as any).isDimmed = !connectedTo.has(n.id) && n.id !== highlightId; });
    edges.forEach(e => {
      e.style = { ...e.style, opacity: directEdges.has(e.id) ? 1 : 0.08, strokeWidth: directEdges.has(e.id) ? 2 : 1.5 };
    });
  }

  // ── Risk cascade ──
  const riskIds = new Set<string>();
  nodes.forEach(n => { const d = n.data as any; if (RISK_STATUSES.has(d.status)) riskIds.add(n.id); });
  const downstream = new Set<string>();
  edges.forEach(e => { if (riskIds.has(e.source)) downstream.add(e.target); });
  nodes.forEach(n => {
    const d = n.data as any;
    if (riskIds.has(n.id))         d.isRisk = true;
    else if (downstream.has(n.id)) d.isAffected = true;
  });

  return { nodes, edges };
}

// ─────────────────────────────────────────────────────────
// Shared panel shell
// ─────────────────────────────────────────────────────────
function Panel({ title, sub, icon: Icon, accent, onClose, footer, children }: {
  title: string; sub?: string; icon: React.ComponentType<any>;
  accent: string; onClose: () => void; footer?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <div style={{
      position: "absolute", top: 16, right: 16, bottom: 16, zIndex: 20,
      width: 300, background: C.white, border: `1px solid ${C.border}`,
      borderRadius: 4, display: "flex", flexDirection: "column",
      boxShadow: "0 2px 16px rgba(44,40,36,0.09)", overflow: "hidden",
      fontFamily: "'Inter','Noto Sans JP',sans-serif",
    }}>
      <div style={{ padding: "16px 18px 14px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
        <Icon style={{ width: 14, height: 14, color: accent }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 10, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.09em", color: C.muted, marginBottom: 2 }}>{title}</p>
          {sub && <p style={{ fontSize: 11, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</p>}
        </div>
        <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: C.muted, padding: 4, lineHeight: 0 }}>
          <X style={{ width: 14, height: 14 }} />
        </button>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: "16px 18px" }}>
        {children}
      </div>
      {footer && (
        <div style={{ padding: "12px 18px", borderTop: `1px solid ${C.border}`, display: "flex", gap: 8, flexShrink: 0 }}>
          {footer}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Form helpers
// ─────────────────────────────────────────────────────────
const fld: React.CSSProperties = {
  width: "100%", padding: "7px 10px", fontSize: 12, color: C.text,
  background: C.white, border: `1px solid ${C.border}`, borderRadius: 3,
  outline: "none", fontFamily: "inherit", boxSizing: "border-box", resize: "vertical",
};
const sel: React.CSSProperties = { ...fld, resize: undefined };

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 13 }}>
      <label style={{ display: "block", fontSize: 9.5, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.09em", color: C.muted, marginBottom: 5 }}>{label}</label>
      {children}
    </div>
  );
}

function Btn({ onClick, children, variant = "primary", disabled = false, style }: {
  onClick: () => void; children: React.ReactNode; variant?: "primary" | "ghost" | "danger";
  disabled?: boolean; style?: React.CSSProperties;
}) {
  const bg = variant === "primary" ? C.text
    : variant === "danger" ? "rgba(184,120,120,0.08)"
    : "transparent";
  const color = variant === "primary" ? "#fff"
    : variant === "danger" ? C.red
    : C.muted;
  const border = variant === "ghost" ? `1px solid ${C.border}` : variant === "danger" ? `1px solid ${C.red}40` : "none";

  return (
    <button onClick={onClick} disabled={disabled} style={{
      display: "inline-flex", alignItems: "center", gap: 5, padding: "7px 14px",
      background: bg, color, border, borderRadius: 3,
      fontSize: 11.5, fontWeight: 500, cursor: disabled ? "not-allowed" : "pointer",
      opacity: disabled ? 0.5 : 1, letterSpacing: "0.01em", fontFamily: "inherit",
      whiteSpace: "nowrap", ...style,
    }}>{children}</button>
  );
}

// ─────────────────────────────────────────────────────────
// Edit panel
// ─────────────────────────────────────────────────────────
function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "たった今";
  if (m < 60) return `${m}分前`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}時間前`;
  const day = Math.floor(h / 24);
  return `${day}日前`;
}

function EditPanel({ node, projectId, onClose, invalidate }: {
  node: Node; projectId: number; onClose: () => void; invalidate: (t: string) => void;
}) {
  const d = node.data as HddNodeData & { outlineId?: number };
  const { nodeType, rawId } = d;
  const meta = NODE_META[nodeType] ?? NODE_META.rq;
  const objectType = OBJ_TYPE[nodeType] ?? nodeType;

  const [tab, setTab] = useState<"edit" | "history">("edit");
  const [form, setForm] = useState<Record<string, any>>({
    title: d.label ?? "", statement: d.label ?? "",
    status: d.status ?? "open", priority: "",
    description: "", answerSummary: "", confidenceScore: "", rationale: "", severity: d.sub ?? "",
    heading: d.label ?? "", keyMessage: d.sub ?? "",
  });
  const [reason, setReason] = useState("");
  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }));

  const updateRQ      = useUpdateResearchQuestion();
  const updateHyp     = useUpdateHypothesis();
  const updateGap     = useUpdateGap();
  const updateTask    = useUpdateTask();
  const updateOutline = useUpdateOutlineBlock();
  const recordChange  = useCreateChangeLogEntry();
  const [saving, setSaving] = useState(false);
  const [saved,  setSaved]  = useState(false);

  const { data: historyEntries = [], refetch: refetchHistory } = useListChangeLog(
    projectId,
    { objectType, objectId: rawId },
    { query: { enabled: tab === "history" } }
  );

  const save = async () => {
    setSaving(true);
    try {
      let summary = "";
      if (nodeType === "rq") {
        await updateRQ.mutateAsync({ projectId, rqId: rawId, data: { title: form.title, status: form.status, description: form.description || null, answerSummary: form.answerSummary || null, priority: form.priority || undefined } });
        summary = `タイトル: "${form.title}" / ステータス: ${form.status}`;
        invalidate("rq");
      } else if (nodeType === "hypothesis") {
        await updateHyp.mutateAsync({ projectId, hypothesisId: rawId, data: { statement: form.statement, status: form.status, confidenceScore: form.confidenceScore ? Number(form.confidenceScore) : null, rationale: form.rationale || null } });
        summary = `ステータス: ${form.status} / 信頼度: ${form.confidenceScore || "—"}`;
        invalidate("hypothesis");
      } else if (nodeType === "outline") {
        if (d.outlineId) {
          await updateOutline.mutateAsync({ projectId, outlineId: d.outlineId, blockId: rawId, data: { heading: form.heading || null, keyMessage: form.keyMessage || null } });
          summary = `見出し: "${form.heading}"`;
          invalidate("outline");
        }
      } else if (nodeType === "gap") {
        await updateGap.mutateAsync({ projectId, gapId: rawId, data: { title: form.title, status: form.status, severity: form.severity || undefined } });
        summary = `タイトル: "${form.title}" / ステータス: ${form.status}`;
        invalidate("gap");
      } else if (nodeType === "task") {
        await updateTask.mutateAsync({ projectId, taskId: rawId, data: { title: form.title, status: form.status } });
        summary = `タイトル: "${form.title}" / ステータス: ${form.status}`;
        invalidate("task");
      }
      if (summary) {
        await recordChange.mutateAsync({
          projectId,
          data: { objectType, objectId: rawId, summary, reason: reason.trim() || undefined }
        });
        setReason("");
      }
      setSaved(true); setTimeout(() => setSaved(false), 1800);
    } catch (e) { console.error(e); } finally { setSaving(false); }
  };

  const editable = nodeType !== "source" && nodeType !== "review";
  const tabStyle = (active: boolean): React.CSSProperties => ({
    flex: 1, padding: "7px 0", fontSize: 10.5, fontWeight: active ? 700 : 500,
    background: "none", border: "none", borderBottom: active ? `2px solid ${C.text}` : `2px solid transparent`,
    color: active ? C.text : C.muted, cursor: "pointer", letterSpacing: "0.06em",
    textTransform: "uppercase" as const, fontFamily: "inherit",
  });

  return (
    <Panel
      title={`${meta.label}`}
      sub={form.title || form.statement || form.heading}
      icon={meta.Icon}
      accent={meta.accent}
      onClose={onClose}
      footer={tab === "edit" && editable ? (
        <>
          <Btn onClick={save} disabled={saving}><Save style={{ width: 12, height: 12 }} />{saved ? "保存済 ✓" : saving ? "保存中..." : "保存"}</Btn>
          <Btn onClick={onClose} variant="ghost">閉じる</Btn>
        </>
      ) : undefined}
    >
      {/* Tabs */}
      <div style={{ display: "flex", marginBottom: 14, borderBottom: `1px solid ${C.border}`, marginLeft: -18, marginRight: -18, paddingLeft: 18, paddingRight: 18 }}>
        <button style={tabStyle(tab === "edit")} onClick={() => setTab("edit")}>編集</button>
        <button style={tabStyle(tab === "history")} onClick={() => { setTab("history"); refetchHistory(); }}>
          <History style={{ width: 10, height: 10, display: "inline", marginRight: 4, verticalAlign: "middle" }} />
          変更履歴
        </button>
      </div>

      {/* Edit tab */}
      {tab === "edit" && (<>
        {nodeType === "rq" && (<>
          <Field label="タイトル"><input value={form.title} onChange={e => set("title", e.target.value)} style={fld} /></Field>
          <Field label="ステータス">
            <select value={form.status} onChange={e => set("status", e.target.value)} style={sel}>
              <option value="open">Open</option><option value="in_progress">In Progress</option>
              <option value="answered">Answered</option><option value="blocked">Blocked</option>
            </select>
          </Field>
          <Field label="優先度">
            <select value={form.priority} onChange={e => set("priority", e.target.value)} style={sel}>
              <option value="">—</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
            </select>
          </Field>
          <Field label="説明"><textarea rows={3} value={form.description} onChange={e => set("description", e.target.value)} style={fld} /></Field>
          <Field label="回答サマリー"><textarea rows={3} value={form.answerSummary} onChange={e => set("answerSummary", e.target.value)} style={fld} /></Field>
        </>)}
        {nodeType === "hypothesis" && (<>
          <Field label="仮説ステートメント"><textarea rows={3} value={form.statement} onChange={e => set("statement", e.target.value)} style={fld} /></Field>
          <Field label="ステータス">
            <select value={form.status} onChange={e => set("status", e.target.value)} style={sel}>
              <option value="draft">Draft</option><option value="plausible">Plausible</option>
              <option value="validated">Validated</option><option value="weakened">Weakened</option><option value="rejected">Rejected</option>
            </select>
          </Field>
          <Field label="信頼度 (0–100)"><input type="number" min={0} max={100} value={form.confidenceScore} onChange={e => set("confidenceScore", e.target.value)} style={fld} /></Field>
          <Field label="根拠"><textarea rows={3} value={form.rationale} onChange={e => set("rationale", e.target.value)} style={fld} /></Field>
        </>)}
        {nodeType === "gap" && (<>
          <Field label="タイトル"><input value={form.title} onChange={e => set("title", e.target.value)} style={fld} /></Field>
          <Field label="ステータス">
            <select value={form.status} onChange={e => set("status", e.target.value)} style={sel}>
              <option value="open">Open</option><option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option><option value="closed">Closed</option>
            </select>
          </Field>
          <Field label="深刻度">
            <select value={form.severity} onChange={e => set("severity", e.target.value)} style={sel}>
              <option value="">—</option><option value="critical">Critical</option><option value="high">High</option>
              <option value="medium">Medium</option><option value="low">Low</option>
            </select>
          </Field>
        </>)}
        {nodeType === "outline" && (<>
          <Field label="セクション見出し">
            <input value={form.heading} onChange={e => set("heading", e.target.value)} style={fld} />
          </Field>
          <Field label="キーメッセージ">
            <textarea rows={3} value={form.keyMessage} onChange={e => set("keyMessage", e.target.value)} style={fld} />
          </Field>
          {!d.outlineId && (
            <p style={{ fontSize: 10, color: C.red, marginTop: -8, marginBottom: 8 }}>
              ※ アウトラインが存在しないため保存できません。Outlineページで作成してください。
            </p>
          )}
        </>)}
        {nodeType === "task" && (<>
          <Field label="タイトル"><input value={form.title} onChange={e => set("title", e.target.value)} style={fld} /></Field>
          <Field label="ステータス">
            <select value={form.status} onChange={e => set("status", e.target.value)} style={sel}>
              <option value="todo">To Do</option><option value="doing">Doing</option><option value="done">Done</option>
            </select>
          </Field>
        </>)}
        {!editable && (
          <p style={{ fontSize: 12, color: C.muted, lineHeight: 1.7, textAlign: "center", padding: "24px 0" }}>
            専用ページで管理してください。
          </p>
        )}
        {editable && (
          <div style={{ marginTop: 4, paddingTop: 12, borderTop: `1px dashed ${C.border}` }}>
            <Field label="変更理由（任意）">
              <textarea
                rows={2}
                value={reason}
                onChange={e => setReason(e.target.value)}
                placeholder="なぜこの変更を行いましたか？"
                style={{ ...fld, fontSize: 11.5, color: C.muted }}
              />
            </Field>
          </div>
        )}
      </>)}

      {/* History tab */}
      {tab === "history" && (
        <div>
          {historyEntries.length === 0 ? (
            <div style={{ textAlign: "center", padding: "32px 0", color: C.muted }}>
              <Clock style={{ width: 28, height: 28, marginBottom: 10, opacity: 0.3 }} />
              <p style={{ fontSize: 12 }}>変更履歴がありません</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
              {historyEntries.map((entry, i) => (
                <div key={entry.id} style={{
                  padding: "11px 0", borderBottom: i < historyEntries.length - 1 ? `1px solid ${C.border}` : "none",
                  display: "flex", gap: 10, alignItems: "flex-start",
                }}>
                  <div style={{ width: 24, height: 24, borderRadius: "50%", background: C.bg, border: `1px solid ${C.border}`, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", marginTop: 1 }}>
                    <Clock style={{ width: 10, height: 10, color: C.muted }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 3 }}>
                      <span style={{ fontSize: 9.5, color: C.muted, fontWeight: 500 }}>{formatRelativeTime(entry.createdAt)}</span>
                    </div>
                    <p style={{ fontSize: 11.5, color: C.text, margin: "0 0 4px", lineHeight: 1.5, fontWeight: 500 }}>{entry.summary}</p>
                    {entry.reason && (
                      <div style={{ display: "flex", gap: 5, alignItems: "flex-start", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 3, padding: "5px 8px" }}>
                        <span style={{ fontSize: 9, color: C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", flexShrink: 0, paddingTop: 1 }}>理由</span>
                        <p style={{ fontSize: 11, color: C.muted, margin: 0, lineHeight: 1.5 }}>{entry.reason}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}

// ─────────────────────────────────────────────────────────
// Create panel
// ─────────────────────────────────────────────────────────
function CreatePanel({ nodeType, projectId, onClose, invalidate, existingOutlineId }: {
  nodeType: string; projectId: number; onClose: () => void; invalidate: (t: string) => void;
  existingOutlineId?: number | null;
}) {
  const meta = NODE_META[nodeType] ?? NODE_META.rq;
  const createRQ      = useCreateResearchQuestion();
  const createHyp     = useCreateHypothesis();
  const createSrc     = useCreateSource();
  const createGap     = useCreateGap();
  const createTask    = useCreateTask();
  const createOutline = useCreateOutline();
  const createBlock   = useCreateOutlineBlock();
  const [form, setForm] = useState<Record<string, any>>({
    title: "", statement: "", status: "draft", priority: "medium",
    gapType: "evidence", severity: "medium", taskType: "research",
    sourceType: "url", url: "", description: "", bulkUrls: "",
    heading: "", keyMessage: "",
  });
  const [bulk, setBulk] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done,   setDone]   = useState(false);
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
      } else if (nodeType === "outline") {
        let outlineId = existingOutlineId;
        if (!outlineId) {
          const ol = await createOutline.mutateAsync({ projectId, data: { title: "アウトライン" } });
          outlineId = ol.id;
        }
        if (outlineId) {
          await createBlock.mutateAsync({ projectId, outlineId, data: { blockType: "section", heading: form.heading || "新しいセクション", keyMessage: form.keyMessage || null } });
          invalidate("outline");
        }
      } else if (nodeType === "source") {
        if (bulk) {
          for (const url of form.bulkUrls.split("\n").map((u: string) => u.trim()).filter(Boolean)) {
            await createSrc.mutateAsync({ projectId, data: { sourceType: "url", title: url, url } });
          }
        } else {
          await createSrc.mutateAsync({ projectId, data: { sourceType: form.sourceType, title: form.title, url: form.url || null, description: form.description || null } });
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
      setForm(f => ({ ...f, title: "", statement: "", url: "", description: "", bulkUrls: "", heading: "", keyMessage: "" }));
      setTimeout(() => setDone(false), 1800);
    } catch (e) { console.error(e); } finally { setSaving(false); }
  };

  return (
    <Panel
      title={nodeType === "source" ? "ソース取り込み" : `${meta.label}を追加`}
      icon={meta.Icon}
      accent={meta.accent}
      onClose={onClose}
      footer={nodeType !== "review" ? (
        <>
          <Btn onClick={submit} disabled={saving} style={{ flex: 1, justifyContent: "center" }}>
            <Plus style={{ width: 12, height: 12 }} />
            {done ? "追加しました ✓" : saving ? "処理中..." : "追加"}
          </Btn>
          <Btn onClick={onClose} variant="ghost">閉じる</Btn>
        </>
      ) : undefined}
    >
      {nodeType === "rq" && (<>
        <Field label="リサーチクエスチョン">
          <input placeholder="例：市場参入で最も重要な課題は？" value={form.title} onChange={e => set("title", e.target.value)} style={fld} />
        </Field>
        <Field label="優先度">
          <select value={form.priority} onChange={e => set("priority", e.target.value)} style={sel}>
            <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
          </select>
        </Field>
        <Field label="説明"><textarea rows={3} placeholder="背景・文脈..." value={form.description} onChange={e => set("description", e.target.value)} style={fld} /></Field>
      </>)}
      {nodeType === "hypothesis" && (<>
        <Field label="仮説ステートメント">
          <textarea rows={3} placeholder="例：WTPは月額5万円以上" value={form.statement} onChange={e => set("statement", e.target.value)} style={fld} />
        </Field>
        <Field label="初期ステータス">
          <select value={form.status} onChange={e => set("status", e.target.value)} style={sel}>
            <option value="draft">Draft</option><option value="plausible">Plausible</option>
          </select>
        </Field>
        <Field label="優先度">
          <select value={form.priority} onChange={e => set("priority", e.target.value)} style={sel}>
            <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
          </select>
        </Field>
      </>)}
      {nodeType === "outline" && (<>
        <p style={{ fontSize: 11, color: C.muted, marginBottom: 14, lineHeight: 1.7 }}>
          アウトラインの新しいセクションを追加します。アウトラインがない場合は自動作成します。
        </p>
        <Field label="セクション見出し">
          <input placeholder="例：市場機会の分析" value={form.heading} onChange={e => set("heading", e.target.value)} style={fld} />
        </Field>
        <Field label="キーメッセージ">
          <textarea rows={3} placeholder="例：このセクションで主張すること..." value={form.keyMessage} onChange={e => set("keyMessage", e.target.value)} style={fld} />
        </Field>
      </>)}
      {nodeType === "source" && (<>
        <div style={{ display: "flex", borderBottom: `1px solid ${C.border}`, marginBottom: 16 }}>
          {["single", "bulk"].map(m => (
            <button key={m} onClick={() => setBulk(m === "bulk")} style={{
              flex: 1, padding: "8px 0", fontSize: 11, fontWeight: 500,
              background: "none", border: "none",
              borderBottom: (m === "bulk") === bulk ? `2px solid ${C.text}` : "2px solid transparent",
              color: (m === "bulk") === bulk ? C.text : C.muted, cursor: "pointer",
            }}>
              {m === "single" ? "単体" : "一括 URL"}
            </button>
          ))}
        </div>
        {!bulk ? (<>
          <Field label="タイプ">
            <select value={form.sourceType} onChange={e => set("sourceType", e.target.value)} style={sel}>
              <option value="url">URL / Web</option><option value="pdf">PDF</option>
              <option value="transcript">トランスクリプト</option><option value="note">ノート</option><option value="other">その他</option>
            </select>
          </Field>
          <Field label="タイトル"><input placeholder="ソース名" value={form.title} onChange={e => set("title", e.target.value)} style={fld} /></Field>
          <Field label="URL"><input placeholder="https://..." value={form.url} onChange={e => set("url", e.target.value)} style={fld} /></Field>
        </>) : (<>
          <p style={{ fontSize: 11, color: C.muted, marginBottom: 10, lineHeight: 1.6 }}>URLを1行1つで入力。まとめて登録します。</p>
          <Field label="URLs（1行1URL）">
            <textarea rows={9} placeholder={"https://example.com/1\nhttps://example.com/2"} value={form.bulkUrls} onChange={e => set("bulkUrls", e.target.value)} style={{ ...fld, fontFamily: "monospace", fontSize: 11 }} />
          </Field>
          <p style={{ fontSize: 10, color: C.muted }}>{form.bulkUrls.split("\n").filter((u: string) => u.trim()).length} 件</p>
        </>)}
      </>)}
      {nodeType === "gap" && (<>
        <Field label="ギャップタイトル"><input placeholder="例：競合価格データ不足" value={form.title} onChange={e => set("title", e.target.value)} style={fld} /></Field>
        <Field label="タイプ">
          <select value={form.gapType} onChange={e => set("gapType", e.target.value)} style={sel}>
            <option value="evidence">Evidence</option><option value="analysis">Analysis</option>
            <option value="interview">Interview</option><option value="data">Data</option><option value="other">Other</option>
          </select>
        </Field>
        <Field label="深刻度">
          <select value={form.severity} onChange={e => set("severity", e.target.value)} style={sel}>
            <option value="critical">Critical</option><option value="high">High</option>
            <option value="medium">Medium</option><option value="low">Low</option>
          </select>
        </Field>
      </>)}
      {nodeType === "task" && (<>
        <Field label="タスクタイトル"><input placeholder="例：市場規模データ収集" value={form.title} onChange={e => set("title", e.target.value)} style={fld} /></Field>
        <Field label="タスクタイプ">
          <select value={form.taskType} onChange={e => set("taskType", e.target.value)} style={sel}>
            <option value="research">Research</option><option value="analysis">Analysis</option>
            <option value="interview">Interview</option><option value="revision">Revision</option><option value="other">Other</option>
          </select>
        </Field>
      </>)}
      {nodeType === "review" && (
        <p style={{ fontSize: 12, color: C.muted, lineHeight: 1.7, textAlign: "center", padding: "24px 0" }}>
          Review は専用ページで作成してください。
        </p>
      )}
    </Panel>
  );
}

// ─────────────────────────────────────────────────────────
// Link type picker modal
// ─────────────────────────────────────────────────────────
interface ConnectNode { id: string; nodeType: string; label: string; rawId: number; }

function LinkPicker({ from, to, projectId, onConfirm, onCancel }: {
  from: ConnectNode; to: ConnectNode; projectId: number;
  onConfirm: () => void; onCancel: () => void;
}) {
  const types = getLinkTypes(from.nodeType, to.nodeType);
  const [sel, setSel] = useState(types[0]?.value ?? "relates_to");
  const [saving, setSaving] = useState(false);
  const createLink = useCreateArtifactLink();

  const confirm = async () => {
    setSaving(true);
    try {
      await createLink.mutateAsync({
        projectId,
        data: { fromObjectType: OBJ_TYPE[from.nodeType], fromObjectId: from.rawId, linkType: sel as any, toObjectType: OBJ_TYPE[to.nodeType], toObjectId: to.rawId },
      });
      onConfirm();
    } catch (e) { console.error(e); setSaving(false); }
  };

  const fromMeta = NODE_META[from.nodeType] ?? NODE_META.rq;
  const toMeta   = NODE_META[to.nodeType]   ?? NODE_META.rq;
  const color = edgeColor(sel);

  return (
    <div style={{
      position: "absolute", inset: 0, zIndex: 50,
      display: "flex", alignItems: "center", justifyContent: "center",
      background: "rgba(248,246,243,0.7)",
    }}>
      <div style={{
        background: C.white, border: `1px solid ${C.border}`,
        borderRadius: 4, padding: 28, width: 420,
        boxShadow: "0 8px 40px rgba(44,40,36,0.12)",
        fontFamily: "'Inter','Noto Sans JP',sans-serif",
      }}>
        <h3 style={{ fontSize: 14, fontWeight: 500, color: C.text, marginBottom: 4, letterSpacing: "-0.01em" }}>
          接続タイプを選択
        </h3>
        <p style={{ fontSize: 11, color: C.muted, marginBottom: 22 }}>2つのオブジェクト間の関係を定義します</p>

        {/* Node pair */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20, padding: "12px 14px", background: C.subtle, borderRadius: 3, border: `1px solid ${C.border}` }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 8.5, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.1em", color: fromMeta.accent, marginBottom: 2 }}>{fromMeta.label}</p>
            <p style={{ fontSize: 12, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{from.label}</p>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, flexShrink: 0 }}>
            <ArrowRight style={{ width: 14, height: 14, color }} />
            <span style={{ fontSize: 8.5, color, letterSpacing: "0.05em", fontWeight: 500 }}>{sel.replace(/_/g, " ")}</span>
          </div>
          <div style={{ flex: 1, minWidth: 0, textAlign: "right" }}>
            <p style={{ fontSize: 8.5, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.1em", color: toMeta.accent, marginBottom: 2 }}>{toMeta.label}</p>
            <p style={{ fontSize: 12, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{to.label}</p>
          </div>
        </div>

        {/* Options */}
        <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 22 }}>
          {types.map(lt => (
            <button key={lt.value} onClick={() => setSel(lt.value)} style={{
              display: "flex", alignItems: "center", gap: 10, padding: "9px 13px",
              background: sel === lt.value ? C.subtle : "transparent",
              border: `1px solid ${sel === lt.value ? C.border : "transparent"}`,
              borderLeft: `2px solid ${sel === lt.value ? edgeColor(lt.value) : "transparent"}`,
              borderRadius: 3, cursor: "pointer", textAlign: "left",
            }}>
              <span style={{ fontSize: 12, color: C.text, fontWeight: sel === lt.value ? 500 : 400 }}>{lt.label}</span>
              {sel === lt.value && <span style={{ marginLeft: "auto", fontSize: 9, color: C.muted }}>選択中</span>}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <Btn onClick={confirm} disabled={saving} style={{ flex: 1, justifyContent: "center" }}>
            <Link2 style={{ width: 12, height: 12 }} />
            {saving ? "作成中..." : "接続を作成"}
          </Btn>
          <Btn onClick={onCancel} variant="ghost">キャンセル</Btn>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Edge action bar
// ─────────────────────────────────────────────────────────
function EdgeBar({ edge, projectId, onClose, onDeleted }: {
  edge: Edge; projectId: number; onClose: () => void; onDeleted: () => void;
}) {
  const [deleting, setDeleting] = useState(false);
  const deleteLink = useDeleteArtifactLink();
  const linkId = (edge.data as any)?.linkId as number | undefined;
  const color = edgeColor(String(edge.label ?? "").replace(/ /g, "_"));

  const del = async () => {
    if (!linkId) return;
    setDeleting(true);
    try { await deleteLink.mutateAsync({ projectId, linkId }); onDeleted(); }
    catch (e) { console.error(e); setDeleting(false); }
  };

  return (
    <div style={{
      position: "absolute", bottom: 16, left: "50%", transform: "translateX(-50%)",
      zIndex: 30, background: C.white, border: `1px solid ${C.border}`,
      borderRadius: 3, padding: "11px 18px", boxShadow: "0 2px 12px rgba(44,40,36,0.09)",
      display: "flex", alignItems: "center", gap: 14,
      fontFamily: "'Inter','Noto Sans JP',sans-serif",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{ width: 20, height: 1.5, background: color }} />
        <span style={{ fontSize: 10, fontWeight: 500, color, textTransform: "uppercase", letterSpacing: "0.06em" }}>
          {String(edge.label ?? "")}
        </span>
        <div style={{ width: 20, height: 1.5, background: color }} />
      </div>
      <span style={{ fontSize: 11, color: C.muted }}>接続を選択中</span>
      <Btn onClick={del} variant="danger" disabled={deleting}>
        <Trash2 style={{ width: 11, height: 11 }} />
        {deleting ? "削除中..." : "削除"}
      </Btn>
      <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: C.muted, padding: 2, lineHeight: 0 }}>
        <X style={{ width: 13, height: 13 }} />
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Stats bar
// ─────────────────────────────────────────────────────────
function StatsBar({ rqs, hyps, srcs, gaps, tasks, links }: any) {
  const stats = [
    { label: "Open RQs",   v: rqs.filter((r: any) => r.status !== "answered").length },
    { label: "Hypotheses", v: hyps.length },
    { label: "Sources",    v: srcs.length },
    { label: "Gaps",       v: gaps.filter((g: any) => g.status !== "resolved").length },
    { label: "接続",        v: links.length },
  ];
  return (
    <div style={{
      position: "absolute", top: 16, left: "50%", transform: "translateX(-50%)",
      zIndex: 10, background: C.white, border: `1px solid ${C.border}`,
      borderRadius: 3, padding: "10px 22px",
      boxShadow: "0 1px 4px rgba(44,40,36,0.07)",
      display: "flex", gap: 26, alignItems: "center",
      fontFamily: "'Inter','Noto Sans JP',sans-serif",
    }}>
      {stats.map(({ label, v }, i) => (
        <div key={label} style={{ textAlign: "center", display: "flex", flexDirection: "column", gap: 2 }}>
          {i > 0 && <div style={{ position: "absolute", left: 0, top: "20%", height: "60%", width: 1, background: C.border }} />}
          <p style={{ fontSize: 8.5, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.1em", color: C.muted }}>{label}</p>
          <p style={{ fontSize: 18, fontWeight: 500, color: C.text, lineHeight: 1 }}>{v}</p>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Legend
// ─────────────────────────────────────────────────────────
function Legend({ onTypeClick }: { onTypeClick: (t: string) => void }) {
  return (
    <div style={{
      position: "absolute", bottom: 80, left: 16, zIndex: 10,
      background: C.white, border: `1px solid ${C.border}`,
      borderRadius: 3, padding: "12px 14px",
      boxShadow: "0 1px 4px rgba(44,40,36,0.07)",
      fontFamily: "'Inter','Noto Sans JP',sans-serif",
    }}>
      <p style={{ fontSize: 8.5, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.1em", color: C.muted, marginBottom: 8 }}>
        ノードタイプ（クリックで追加）
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
        {Object.entries(NODE_META).map(([type, { Icon, label, accent }]) => (
          <button key={type} onClick={() => onTypeClick(type)} style={{
            display: "flex", alignItems: "center", gap: 8, background: "transparent",
            border: "none", cursor: "pointer", padding: "4px 6px", borderRadius: 2,
            textAlign: "left",
          }}
          onMouseEnter={e => (e.currentTarget.style.background = C.subtle)}
          onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
          >
            <Icon style={{ width: 11, height: 11, color: accent, flexShrink: 0 }} />
            <span style={{ fontSize: 11, color: C.text }}>{label}</span>
            <ChevronRight style={{ width: 9, height: 9, color: C.muted, marginLeft: "auto" }} />
          </button>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Connect mode toolbar
// ─────────────────────────────────────────────────────────
function ConnectBar({ active, onToggle, hint }: { active: boolean; onToggle: () => void; hint?: string }) {
  return (
    <div style={{
      position: "absolute", top: 16, right: 16, zIndex: 15,
      display: "flex", alignItems: "center", gap: 8,
      fontFamily: "'Inter','Noto Sans JP',sans-serif",
    }}>
      {active && hint && (
        <div style={{
          background: C.white, border: `1px solid ${C.border}`,
          borderRadius: 3, padding: "8px 13px", fontSize: 11, color: C.text,
          boxShadow: "0 1px 4px rgba(44,40,36,0.07)",
        }}>
          {hint}
        </div>
      )}
      <button onClick={onToggle} style={{
        display: "flex", alignItems: "center", gap: 7,
        padding: "8px 14px",
        background: active ? C.text : C.white,
        border: `1px solid ${active ? C.text : C.border}`,
        borderRadius: 3, cursor: "pointer",
        color: active ? "#fff" : C.muted,
        fontWeight: 500, fontSize: 11,
        boxShadow: "0 1px 4px rgba(44,40,36,0.07)",
        letterSpacing: "0.01em",
      }}>
        {active ? <Unlink style={{ width: 12, height: 12 }} /> : <Link2 style={{ width: 12, height: 12 }} />}
        {active ? "接続モード解除" : "接続モード"}
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────
export default function MapPage() {
  const { projectId } = useAppState();
  const qc = useQueryClient();
  const pid = projectId!;
  const opts = { query: { enabled: !!projectId } };

  const { data: rqs  = [] } = useListResearchQuestions(pid, opts);
  const { data: hyps = [] } = useListHypotheses(pid, opts);
  const { data: srcs = [] } = useListSources(pid, opts);
  const { data: gaps = [] } = useListGaps(pid, opts);
  const { data: tasks = [] } = useListTasks(pid, opts);
  const { data: revs = [] } = useListReviews(pid, opts);
  const { data: links = [] } = useListArtifactLinks(pid, {}, opts);

  // Outline data
  const { data: outlines = [] } = useListOutlines(pid, opts);
  const firstOutlineId = outlines[0]?.id ?? null;
  const { data: outlineData } = useGetOutline(pid, firstOutlineId!, {
    query: { enabled: !!firstOutlineId }
  });
  const outlineBlocks = outlineData?.blocks ?? [];

  const [connectMode,    setConnectMode]    = useState(false);
  const [connectSource,  setConnectSource]  = useState<ConnectNode | null>(null);
  const [linkPicker,     setLinkPicker]     = useState<{ from: ConnectNode; to: ConnectNode } | null>(null);
  const [editNode,       setEditNode]       = useState<Node | null>(null);
  const [createType,     setCreateType]     = useState<string | null>(null);
  const [selectedEdge,   setSelectedEdge]   = useState<Edge | null>(null);
  const [highlightedId,  setHighlightedId]  = useState<string | null>(null);

  const invalidate = useCallback((type: string) => {
    const map: Record<string, string> = {
      rq: "research-questions", hypothesis: "hypotheses", source: "sources",
      gap: "gaps", task: "tasks", review: "reviews",
    };
    const k = map[type];
    if (k) qc.invalidateQueries({ queryKey: [`/api/projects/${pid}/${k}`] });
    if (type === "outline") {
      qc.invalidateQueries({ queryKey: [`/api/projects/${pid}/outlines`] });
      if (firstOutlineId) qc.invalidateQueries({ queryKey: [`/api/projects/${pid}/outlines/${firstOutlineId}`] });
    }
  }, [qc, pid, firstOutlineId]);

  const invalidateLinks = useCallback(() => {
    qc.invalidateQueries({ queryKey: [`/api/projects/${pid}/links`] });
  }, [qc, pid]);

  const { nodes, edges } = useMemo(
    () => buildGraph(rqs, hyps, srcs, gaps, tasks, revs, outlineBlocks, firstOutlineId, links, connectSource?.id ?? null, connectMode, highlightedId),
    [rqs, hyps, srcs, gaps, tasks, revs, outlineBlocks, firstOutlineId, links, connectSource, connectMode, highlightedId]
  );

  const onNodeClick = useCallback((_: any, node: Node) => {
    const d = node.data as HddNodeData;
    const clicked: ConnectNode = { id: node.id, nodeType: d.nodeType, label: d.label, rawId: d.rawId };

    if (connectMode) {
      if (!connectSource) { setConnectSource(clicked); return; }
      if (connectSource.id === node.id) { setConnectSource(null); return; }
      setLinkPicker({ from: connectSource, to: clicked }); setConnectSource(null); return;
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
    setHighlightedId(null); setEditNode(null); setCreateType(null); setSelectedEdge(null);
    if (connectMode) setConnectSource(null);
  }, [connectMode]);

  const toggleConnect = useCallback(() => {
    setConnectMode(p => !p); setConnectSource(null); setEditNode(null);
    setCreateType(null); setHighlightedId(null); setSelectedEdge(null);
  }, []);

  const hint = connectSource
    ? `"${connectSource.label.slice(0, 22)}…" → 接続先をクリック`
    : "接続元ノードをクリック";

  if (!projectId) {
    return (
      <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: C.muted, background: C.bg, fontFamily: "'Inter','Noto Sans JP',sans-serif" }}>
        プロジェクトを選択してください
      </div>
    );
  }

  return (
    <div style={{ width: "100%", height: "100%", position: "relative", background: C.bg }}>
      <StatsBar rqs={rqs} hyps={hyps} srcs={srcs} gaps={gaps} tasks={tasks} links={links} />
      <ConnectBar active={connectMode} onToggle={toggleConnect} hint={connectMode ? hint : undefined} />

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        minZoom={0.2}
        maxZoom={2.5}
        proOptions={{ hideAttribution: true }}
        style={{ background: C.bg }}
        nodesDraggable
        nodesConnectable={false}
        elementsSelectable
      >
        <Background
          color="#ddd8d0"
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1}
        />
        <Controls />
        <MiniMap
          nodeColor={(n: Node) => {
            const d = n.data as any;
            if (d.isConnectSource) return C.amber;
            if (d.isRisk)          return C.red;
            if (d.isAffected)      return C.amber;
            return getStatus(d.status).border;
          }}
          maskColor="rgba(248,246,243,0.6)"
        />
      </ReactFlow>

      <Legend onTypeClick={t => { setCreateType(t); setEditNode(null); setHighlightedId(null); }} />

      {editNode && !connectMode && (
        <EditPanel key={editNode.id} node={editNode} projectId={pid} onClose={() => { setEditNode(null); setHighlightedId(null); }} invalidate={invalidate} />
      )}
      {createType && !connectMode && (
        <CreatePanel key={createType} nodeType={createType} projectId={pid} onClose={() => setCreateType(null)} invalidate={invalidate} existingOutlineId={firstOutlineId} />
      )}
      {selectedEdge && (
        <EdgeBar edge={selectedEdge} projectId={pid} onClose={() => setSelectedEdge(null)} onDeleted={() => { setSelectedEdge(null); invalidateLinks(); }} />
      )}
      {linkPicker && (
        <LinkPicker from={linkPicker.from} to={linkPicker.to} projectId={pid} onConfirm={() => { setLinkPicker(null); invalidateLinks(); }} onCancel={() => setLinkPicker(null)} />
      )}

      {nodes.length === 0 && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none", fontFamily: "'Inter','Noto Sans JP',sans-serif" }}>
          <p style={{ fontSize: 13, color: C.muted, marginBottom: 6, fontWeight: 500 }}>データがありません</p>
          <p style={{ fontSize: 11, color: "#b0a898" }}>左下のレジェンドから追加できます。</p>
        </div>
      )}

      {nodes.length > 1 && links.length === 0 && !connectMode && (
        <div style={{
          position: "absolute", bottom: 16, left: "50%", transform: "translateX(-50%)",
          zIndex: 10, background: C.white, border: `1px solid ${C.border}`,
          borderRadius: 3, padding: "8px 16px",
          boxShadow: "0 1px 4px rgba(44,40,36,0.07)",
          fontSize: 11, color: C.muted,
          display: "flex", alignItems: "center", gap: 7, pointerEvents: "none",
          fontFamily: "'Inter','Noto Sans JP',sans-serif",
        }}>
          <Link2 style={{ width: 11, height: 11 }} />
          右上の「接続モード」でノード間を繋げましょう
        </div>
      )}
    </div>
  );
}
