import { useCallback, useMemo, useState } from "react";
import { useAppState } from "@/hooks/use-app-state";
import {
  useListResearchQuestions,
  useListHypotheses,
  useListSources,
  useListGaps,
  useListTasks,
  useListReviews,
} from "@workspace/api-client-react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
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
} from "lucide-react";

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
const DEFAULT_STYLE = { bg: "#111118", border: "#4b5563", text: "#9ca3af", glow: "rgba(75,85,99,0.2)" };

function getS(status: string) {
  return STATUS_COLORS[status] ?? DEFAULT_STYLE;
}

const RISK_STATUSES = new Set(["blocked", "rejected", "weakened"]);

const NODE_META: Record<string, { Icon: React.ComponentType<any>; label: string; accentColor: string }> = {
  rq:         { Icon: HelpCircle,    label: "Research Question", accentColor: "#3b82f6" },
  hypothesis: { Icon: Lightbulb,     label: "Hypothesis",        accentColor: "#818cf8" },
  source:     { Icon: Database,      label: "Source",            accentColor: "#6366f1" },
  gap:        { Icon: Target,        label: "Gap",               accentColor: "#ef4444" },
  task:       { Icon: CheckCircle2,  label: "Task",              accentColor: "#22c55e" },
  review:     { Icon: MessageSquare, label: "Review",            accentColor: "#a855f7" },
};

function HddNode({ data, selected }: { data: any; selected: boolean }) {
  const meta = NODE_META[data.nodeType] ?? NODE_META.rq;
  const s = getS(data.status);
  const { Icon } = meta;

  const isRisk = data.isRisk;
  const isAffected = data.isAffected;
  const isDimmed = data.isDimmed;

  let borderColor = s.border;
  let shadowColor = s.glow;

  if (isRisk) {
    borderColor = "#ef4444";
    shadowColor = "rgba(239,68,68,0.5)";
  } else if (isAffected) {
    borderColor = "#f97316";
    shadowColor = "rgba(249,115,22,0.4)";
  }

  return (
    <div style={{
      background: s.bg,
      border: `1.5px solid ${borderColor}`,
      boxShadow: selected
        ? `0 0 0 2px rgba(99,102,241,0.6), 0 0 20px ${shadowColor}`
        : `0 0 14px ${shadowColor}`,
      borderRadius: 10,
      padding: "10px 14px",
      minWidth: 155,
      maxWidth: 210,
      opacity: isDimmed ? 0.2 : 1,
      transition: "opacity 0.25s, box-shadow 0.25s, border-color 0.25s",
      cursor: "pointer",
    }}>
      <Handle
        type="target"
        position={Position.Top}
        style={{ background: borderColor, width: 7, height: 7, border: "none", top: -4 }}
      />
      <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 5 }}>
        <div style={{ background: `${meta.accentColor}1a`, borderRadius: 5, padding: 4, display: "flex" }}>
          <Icon style={{ width: 13, height: 13, color: meta.accentColor }} />
        </div>
        <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.09em", color: s.text, opacity: 0.65 }}>
          {meta.label}
        </span>
        {(isRisk || isAffected) && (
          <AlertTriangle style={{ width: 11, height: 11, color: isRisk ? "#ef4444" : "#f97316", marginLeft: "auto" }} />
        )}
      </div>
      <p style={{ fontSize: 12, fontWeight: 600, color: "#f1f5f9", lineHeight: 1.4, marginBottom: 6, wordBreak: "break-word" }}>
        {data.label}
      </p>
      {data.sub && (
        <p style={{ fontSize: 10, color: "#94a3b8", lineHeight: 1.3, marginBottom: 5 }}>{data.sub}</p>
      )}
      <span style={{
        display: "inline-block", fontSize: 9, fontWeight: 700, textTransform: "uppercase",
        letterSpacing: "0.08em", color: s.text,
        background: `${borderColor}18`, border: `1px solid ${borderColor}35`,
        borderRadius: 4, padding: "2px 6px",
      }}>
        {(data.status || "").replace(/_/g, " ")}
      </span>
      <Handle
        type="source"
        position={Position.Bottom}
        style={{ background: borderColor, width: 7, height: 7, border: "none", bottom: -4 }}
      />
    </div>
  );
}

const nodeTypes = { hdd: HddNode };

const H_GAP = 230;
const V_GAP = 190;
const LAYERS: Record<string, number> = { rq: 0, hypothesis: 1, source: 2, gap: 2, task: 3, review: 3 };
const LAYER_X_OFFSET: Record<string, number> = { source: -1, gap: 1, review: 1 };

function centerX(count: number, idx: number, offset = 0): number {
  return (idx - (count - 1) / 2) * H_GAP + offset * H_GAP * 1.5;
}

function buildGraphData(
  rqs: any[], hypotheses: any[], sources: any[], gaps: any[], tasks: any[], reviews: any[],
  highlighted: string | null
) {
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  const riskSet = new Set<string>();

  const isRisk = (item: any) => RISK_STATUSES.has(item?.status);
  const allItems = [...rqs, ...hypotheses, ...gaps, ...tasks];
  allItems.forEach(it => { if (isRisk(it)) riskSet.add(String(it.id)); });

  const connectedToHighlighted = new Set<string>();
  const directEdges = new Set<string>();

  function addNode(id: string, nodeType: string, label: string, status: string, sub?: string, extra?: object) {
    const meta = { id, type: "hdd", data: { nodeType, label, status, sub: sub || null, isRisk: false, isAffected: false, isDimmed: false, ...extra }, position: { x: 0, y: 0 } };
    nodes.push(meta as Node);
  }

  function addEdge(srcId: string, tgtId: string, color: string, dashed = false) {
    edges.push({
      id: `e-${srcId}-${tgtId}`,
      source: srcId,
      target: tgtId,
      animated: dashed,
      style: { stroke: color, strokeWidth: 1.5, ...(dashed ? { strokeDasharray: "5 4" } : {}) },
      markerEnd: { type: MarkerType.ArrowClosed, color, width: 12, height: 12 },
    });
    if (highlighted) {
      if (srcId === highlighted || tgtId === highlighted) {
        directEdges.add(`e-${srcId}-${tgtId}`);
        connectedToHighlighted.add(srcId);
        connectedToHighlighted.add(tgtId);
      }
    }
  }

  const openRqs = rqs.filter(r => r.status !== "answered");
  openRqs.forEach((rq, i) => addNode(`rq-${rq.id}`, "rq", rq.title, rq.status, rq.priority));

  hypotheses.filter(h => h.status !== "rejected").forEach((hyp, i) =>
    addNode(`hyp-${hyp.id}`, "hypothesis", hyp.statement, hyp.status,
      hyp.confidenceScore != null ? `${hyp.confidenceScore}% confidence` : undefined)
  );

  sources.slice(0, 10).forEach((src, i) =>
    addNode(`src-${src.id}`, "source", src.title, "open", src.sourceType)
  );

  gaps.filter(g => g.status !== "resolved" && g.status !== "closed").forEach((gap, i) =>
    addNode(`gap-${gap.id}`, "gap", gap.title, gap.status, gap.severity)
  );

  tasks.filter(t => t.status !== "done" && t.status !== "cancelled").forEach((task, i) =>
    addNode(`task-${task.id}`, "task", task.title, task.status)
  );

  reviews.filter(r => r.status === "pending" || r.status === "open").forEach((rev, i) =>
    addNode(`rev-${rev.id}`, "review", rev.title, rev.status)
  );

  openRqs.forEach(rq => {
    hypotheses.filter(h => h.status !== "rejected").forEach(hyp => {
      addEdge(`rq-${rq.id}`, `hyp-${hyp.id}`, "#4f46e5");
    });
  });

  hypotheses.filter(h => h.status !== "rejected").forEach(hyp => {
    gaps.filter(g => g.status !== "resolved").forEach(gap => {
      addEdge(`hyp-${hyp.id}`, `gap-${gap.id}`, "#dc2626");
    });
    sources.slice(0, 10).forEach(src => {
      addEdge(`src-${src.id}`, `hyp-${hyp.id}`, "#7c3aed", true);
    });
    reviews.filter(r => r.status === "pending" || r.status === "open").forEach(rev => {
      addEdge(`hyp-${hyp.id}`, `rev-${rev.id}`, "#9333ea", true);
    });
  });

  tasks.filter(t => t.status !== "done").forEach(task => {
    if (task.gapId) {
      addEdge(`gap-${task.gapId}`, `task-${task.id}`, "#16a34a");
    } else {
      gaps.filter(g => g.status !== "resolved").forEach(gap => {
        addEdge(`gap-${gap.id}`, `task-${task.id}`, "#16a34a");
      });
    }
  });

  const nodeGroups: Record<string, Node[]> = { rq: [], hypothesis: [], source: [], gap: [], task: [], review: [] };
  nodes.forEach(n => {
    const t = (n.data as any).nodeType;
    if (nodeGroups[t]) nodeGroups[t].push(n);
  });

  Object.entries(nodeGroups).forEach(([type, grpNodes]) => {
    const layer = LAYERS[type] ?? 0;
    const offset = LAYER_X_OFFSET[type] ?? 0;
    grpNodes.forEach((n, i) => {
      n.position = {
        x: centerX(grpNodes.length, i, offset),
        y: layer * V_GAP,
      };
    });
  });

  if (highlighted) {
    nodes.forEach(n => {
      const d = n.data as any;
      const isConnected = connectedToHighlighted.has(n.id) || n.id === highlighted;
      d.isDimmed = !isConnected;
    });
    edges.forEach(e => {
      e.style = {
        ...e.style,
        opacity: directEdges.has(e.id) ? 1 : 0.12,
        strokeWidth: directEdges.has(e.id) ? 2.5 : 1.5,
      };
    });
  }

  const riskIds = new Set<string>();
  hypotheses.filter(h => RISK_STATUSES.has(h.status)).forEach(h => riskIds.add(`hyp-${h.id}`));
  openRqs.filter(r => RISK_STATUSES.has(r.status)).forEach(r => riskIds.add(`rq-${r.id}`));
  gaps.filter(g => RISK_STATUSES.has(g.status)).forEach(g => riskIds.add(`gap-${g.id}`));

  const downstreamRiskIds = new Set<string>();
  edges.forEach(e => {
    if (riskIds.has(e.source)) downstreamRiskIds.add(e.target);
  });

  nodes.forEach(n => {
    const d = n.data as any;
    if (riskIds.has(n.id)) d.isRisk = true;
    else if (downstreamRiskIds.has(n.id)) d.isAffected = true;
  });

  return { nodes, edges };
}

function Legend() {
  return (
    <div style={{
      position: "absolute", bottom: 80, left: 16, zIndex: 10,
      background: "rgba(8,8,18,0.92)", border: "1px solid rgba(255,255,255,0.08)",
      borderRadius: 10, padding: "12px 16px", backdropFilter: "blur(10px)",
    }}>
      <p style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#64748b", marginBottom: 8 }}>Node Types</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
        {Object.entries(NODE_META).map(([, { Icon, label, accentColor }]) => (
          <div key={label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Icon style={{ width: 12, height: 12, color: accentColor }} />
            <span style={{ fontSize: 11, color: "#cbd5e1" }}>{label}</span>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 10, paddingTop: 8, borderTop: "1px solid rgba(255,255,255,0.07)" }}>
        <p style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#64748b", marginBottom: 6 }}>Cascade Risk</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 10, height: 10, borderRadius: 2, background: "rgba(239,68,68,0.15)", border: "1.5px solid #ef4444" }} />
            <span style={{ fontSize: 11, color: "#cbd5e1" }}>Blocked / Rejected</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 10, height: 10, borderRadius: 2, background: "rgba(249,115,22,0.15)", border: "1.5px solid #f97316" }} />
            <span style={{ fontSize: 11, color: "#cbd5e1" }}>Downstream affected</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailPanel({ node, onClose }: { node: Node; onClose: () => void }) {
  const d = node.data as any;
  const s = getS(d.status);
  const meta = NODE_META[d.nodeType] ?? NODE_META.rq;
  const { Icon } = meta;

  return (
    <div style={{
      position: "absolute", top: 80, right: 16, zIndex: 20,
      background: "rgba(8,8,18,0.96)", border: `1px solid ${s.border}30`,
      borderRadius: 12, padding: 20, width: 280,
      backdropFilter: "blur(14px)",
      boxShadow: `0 8px 40px ${s.glow}`,
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ background: `${meta.accentColor}18`, borderRadius: 6, padding: 6 }}>
            <Icon style={{ width: 15, height: 15, color: meta.accentColor }} />
          </div>
          <span style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: s.text }}>
            {meta.label}
          </span>
        </div>
        <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#475569", padding: 4, lineHeight: 0 }}>
          <X style={{ width: 14, height: 14 }} />
        </button>
      </div>
      <p style={{ fontSize: 13, fontWeight: 600, color: "#f1f5f9", lineHeight: 1.55, marginBottom: 10 }}>{d.label}</p>
      {d.sub && <p style={{ fontSize: 11, color: "#94a3b8", lineHeight: 1.4, marginBottom: 10 }}>{d.sub}</p>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        <span style={{
          fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em",
          color: s.text, background: `${s.border}18`, border: `1px solid ${s.border}35`,
          borderRadius: 4, padding: "3px 8px",
        }}>
          {(d.status || "").replace(/_/g, " ")}
        </span>
      </div>
      {(d.isRisk || d.isAffected) && (
        <div style={{
          marginTop: 12, padding: "8px 10px",
          background: d.isRisk ? "rgba(239,68,68,0.08)" : "rgba(249,115,22,0.08)",
          borderRadius: 8, border: `1px solid ${d.isRisk ? "rgba(239,68,68,0.25)" : "rgba(249,115,22,0.25)"}`,
          display: "flex", alignItems: "flex-start", gap: 8,
        }}>
          <AlertTriangle style={{ width: 13, height: 13, color: d.isRisk ? "#ef4444" : "#f97316", flexShrink: 0, marginTop: 1 }} />
          <p style={{ fontSize: 11, color: d.isRisk ? "#fca5a5" : "#fdba74", lineHeight: 1.45 }}>
            {d.isRisk
              ? "このアイテムはブロック・棄却状態です。下流に影響が伝播します。"
              : "上流にリスクがあります。このアイテムへの影響を確認してください。"}
          </p>
        </div>
      )}
    </div>
  );
}

function StatsBar({ rqs, hypotheses, sources, gaps, tasks, reviews }: any) {
  const stats = [
    { label: "Open RQs",    value: rqs.filter((r: any) => r.status !== "answered").length, color: "#3b82f6" },
    { label: "Hypotheses",  value: hypotheses.filter((h: any) => h.status !== "rejected").length, color: "#818cf8" },
    { label: "Sources",     value: sources.length, color: "#6366f1" },
    { label: "Open Gaps",   value: gaps.filter((g: any) => g.status !== "resolved").length, color: "#ef4444" },
    { label: "Active Tasks",value: tasks.filter((t: any) => t.status !== "done").length, color: "#22c55e" },
    { label: "Reviews",     value: reviews.filter((r: any) => r.status === "pending").length, color: "#a855f7" },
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
          <p style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#64748b", marginBottom: 2 }}>{label}</p>
          <p style={{ fontSize: 20, fontWeight: 800, color, lineHeight: 1 }}>{value}</p>
        </div>
      ))}
    </div>
  );
}

export default function MapPage() {
  const { projectId } = useAppState();
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);

  const { data: rqs = [] }          = useListResearchQuestions(projectId!, { query: { enabled: !!projectId } });
  const { data: hypotheses = [] }   = useListHypotheses(projectId!, { query: { enabled: !!projectId } });
  const { data: sources = [] }      = useListSources(projectId!, { query: { enabled: !!projectId } });
  const { data: gaps = [] }         = useListGaps(projectId!, { query: { enabled: !!projectId } });
  const { data: tasks = [] }        = useListTasks(projectId!, { query: { enabled: !!projectId } });
  const { data: reviews = [] }      = useListReviews(projectId!, { query: { enabled: !!projectId } });

  const { nodes, edges } = useMemo(
    () => buildGraphData(rqs, hypotheses, sources, gaps, tasks, reviews, highlightedId),
    [rqs, hypotheses, sources, gaps, tasks, reviews, highlightedId]
  );

  const onNodeClick = useCallback((_: any, node: Node) => {
    setHighlightedId(prev => prev === node.id ? null : node.id);
    setSelectedNode(prev => prev?.id === node.id ? null : node);
  }, []);

  const onPaneClick = useCallback(() => {
    setHighlightedId(null);
    setSelectedNode(null);
  }, []);

  if (!projectId) {
    return (
      <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#475569", background: "#080812" }}>
        プロジェクトを選択してください
      </div>
    );
  }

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
        minZoom={0.25}
        maxZoom={2.5}
        proOptions={{ hideAttribution: true }}
        style={{ background: "#080812" }}
        nodesDraggable
        nodesConnectable={false}
        elementsSelectable
      >
        <Background color="#1a1a2e" variant={BackgroundVariant.Dots} gap={28} size={1.2} />
        <Controls
          style={{
            background: "rgba(8,8,18,0.92)", border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 8, bottom: 16, left: 16,
          }}
        />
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

      <Legend />
      {selectedNode && (
        <DetailPanel
          node={selectedNode}
          onClose={() => { setSelectedNode(null); setHighlightedId(null); }}
        />
      )}

      {nodes.length === 0 && (
        <div style={{
          position: "absolute", inset: 0, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", pointerEvents: "none",
        }}>
          <p style={{ fontSize: 40, marginBottom: 12 }}>🗺️</p>
          <p style={{ fontSize: 15, fontWeight: 600, color: "#475569", marginBottom: 6 }}>データがありません</p>
          <p style={{ fontSize: 12, color: "#374151" }}>リサーチクエスチョン、仮説などを追加するとグラフが表示されます。</p>
        </div>
      )}
    </div>
  );
}
