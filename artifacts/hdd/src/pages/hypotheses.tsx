import { useState } from "react";
import { useAppState } from "@/hooks/use-app-state";
import { useListHypotheses, useCreateHypothesis, useUpdateHypothesis, useDeleteHypothesis } from "@workspace/api-client-react";
import { Lightbulb, Plus, Trash2, Save } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

const C = {
  bg: "#f8f6f3", white: "#ffffff", text: "#2d2924", muted: "#8b837a",
  border: "#e4dfd8", primary: "#362f29", red: "#b94040", amber: "#b07d2e",
  green: "#3a6b3a",
};

const STATUS_COLORS: Record<string, string> = {
  draft: "#8b837a", plausible: "#b07d2e", validated: "#3a6b3a",
  weakened: "#b07d2e", rejected: "#b94040",
};

const PRIORITY_COLORS: Record<string, string> = {
  high: "#b94040", medium: "#b07d2e", low: "#8b837a",
};

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <span style={{
      display: "inline-block", padding: "1px 7px", borderRadius: 2,
      fontSize: 10, fontWeight: 600, letterSpacing: "0.04em",
      color, border: `1px solid ${color}`, textTransform: "uppercase" as const,
    }}>
      {label}
    </span>
  );
}

const fld: React.CSSProperties = {
  width: "100%", boxSizing: "border-box" as const,
  background: C.bg, border: `1px solid ${C.border}`, borderRadius: 2,
  padding: "8px 10px", fontSize: 13, color: C.text,
  fontFamily: "'Inter','Noto Sans JP',sans-serif", outline: "none",
};

const sel: React.CSSProperties = { ...fld };

function ConfidenceBar({ value }: { value: number }) {
  const color = value >= 80 ? C.green : value >= 50 ? C.amber : C.red;
  return (
    <div style={{ marginTop: 4 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: C.muted, marginBottom: 4 }}>
        <span>Confidence</span><span style={{ fontFamily: "monospace" }}>{value}%</span>
      </div>
      <div style={{ height: 4, background: C.border, borderRadius: 2, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${value}%`, background: color, borderRadius: 2, transition: "width 0.3s" }} />
      </div>
    </div>
  );
}

export default function Hypotheses() {
  const { projectId } = useAppState();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [saving, setSaving] = useState(false);

  const { data: items = [], isLoading } = useListHypotheses(projectId!, {
    query: { enabled: !!projectId }
  });

  const createMutation = useCreateHypothesis({
    mutation: {
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/hypotheses`] });
        setSelectedId(data.id);
        setEditForm({ ...data, confidenceScore: data.confidenceScore ?? 50 });
      }
    }
  });

  const updateMutation = useUpdateHypothesis({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/hypotheses`] })
    }
  });

  const deleteMutation = useDeleteHypothesis({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/hypotheses`] });
        setSelectedId(null);
        setEditForm({});
      }
    }
  });

  if (!projectId) return null;

  const selectedItem = items.find(i => i.id === selectedId);

  const handleSelect = (item: any) => {
    setSelectedId(item.id);
    setEditForm({ ...item, confidenceScore: item.confidenceScore ?? 50 });
  };

  const handleSave = async () => {
    if (!selectedItem) return;
    setSaving(true);
    try {
      await updateMutation.mutateAsync({
        projectId,
        hypothesisId: selectedItem.id,
        data: {
          statement: editForm.statement,
          rationale: editForm.rationale,
          status: editForm.status,
          priority: editForm.priority,
          confidenceScore: editForm.confidenceScore,
        }
      });
    } finally { setSaving(false); }
  };

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", fontFamily: "'Inter','Noto Sans JP',sans-serif", background: C.bg }}>
      {/* Top bar */}
      <div style={{ padding: "14px 20px", borderBottom: `1px solid ${C.border}`, background: C.white, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Lightbulb style={{ width: 15, height: 15, color: C.amber }} />
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase", color: C.text }}>HYPOTHESES</span>
          <span style={{ fontSize: 11, color: C.muted }}>({items.length})</span>
        </div>
        <button
          onClick={() => createMutation.mutate({ projectId, data: { statement: "New Hypothesis", status: "draft", priority: "medium" } })}
          disabled={createMutation.isPending}
          style={{
            display: "flex", alignItems: "center", gap: 5,
            padding: "6px 12px", borderRadius: 2, border: `1px solid ${C.border}`,
            background: C.white, color: C.text, cursor: "pointer", fontSize: 11, fontWeight: 500,
          }}
        >
          <Plus style={{ width: 11, height: 11 }} /> New Hypothesis
        </button>
      </div>

      {/* Body */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* Grid */}
        <div style={{
          flex: selectedItem ? "0 0 50%" : "1",
          overflowY: "auto", padding: 20,
          display: "grid", gridTemplateColumns: selectedItem ? "1fr" : "repeat(auto-fill, minmax(260px, 1fr))", gap: 12,
          alignContent: "start",
        }}>
          {isLoading ? (
            <p style={{ color: C.muted, fontSize: 13, textAlign: "center", padding: 24 }}>読み込み中...</p>
          ) : items.map(item => (
            <button
              key={item.id}
              onClick={() => handleSelect(item)}
              style={{
                textAlign: "left", background: C.white, border: `1px solid ${C.border}`,
                borderLeft: selectedId === item.id ? `3px solid ${C.primary}` : `1px solid ${C.border}`,
                borderRadius: 2, padding: 14, cursor: "pointer",
                boxShadow: selectedId === item.id ? "0 1px 6px rgba(44,40,36,0.07)" : "none",
                transition: "box-shadow 0.15s",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 10, color: C.muted, fontFamily: "monospace", background: C.bg, padding: "1px 6px", borderRadius: 2 }}>{item.code || `H-${item.id}`}</span>
                <Badge label={item.status} color={STATUS_COLORS[item.status] ?? C.muted} />
              </div>
              <p style={{ fontSize: 13, fontWeight: 600, color: C.text, lineHeight: 1.45, margin: "0 0 10px" }}>{item.statement}</p>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Badge label={item.priority} color={PRIORITY_COLORS[item.priority] ?? C.muted} />
              </div>
              <ConfidenceBar value={item.confidenceScore ?? 0} />
            </button>
          ))}
          {items.length === 0 && !isLoading && (
            <p style={{ color: C.muted, fontSize: 13, textAlign: "center", padding: 32 }}>仮説がありません。</p>
          )}
        </div>

        {/* Detail panel */}
        {selectedItem && (
          <div style={{ flex: "0 0 50%", borderLeft: `1px solid ${C.border}`, overflowY: "auto", padding: "28px 32px", background: C.white }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: C.text, letterSpacing: "0.06em", textTransform: "uppercase" }}>仮説の編集</span>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={() => { if (confirm("削除しますか？")) deleteMutation.mutate({ projectId, hypothesisId: selectedItem.id }); }}
                  style={{ padding: "5px 9px", borderRadius: 2, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", color: C.red }}
                >
                  <Trash2 style={{ width: 12, height: 12 }} />
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  style={{
                    display: "flex", alignItems: "center", gap: 5,
                    padding: "5px 12px", borderRadius: 2, border: "none",
                    background: C.primary, color: "#fff", cursor: "pointer", fontSize: 11, fontWeight: 500,
                  }}
                >
                  <Save style={{ width: 11, height: 11 }} />
                  {saving ? "保存中..." : "保存"}
                </button>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div>
                <label style={{ fontSize: 10, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 6 }}>Statement</label>
                <textarea
                  rows={3}
                  value={editForm.statement ?? ""}
                  onChange={e => setEditForm({ ...editForm, statement: e.target.value })}
                  style={{ ...fld, resize: "vertical" as const, fontWeight: 600, fontSize: 14 }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <div>
                  <label style={{ fontSize: 10, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 6 }}>Status</label>
                  <select value={editForm.status ?? ""} onChange={e => setEditForm({ ...editForm, status: e.target.value })} style={sel}>
                    <option value="draft">Draft</option>
                    <option value="plausible">Plausible</option>
                    <option value="validated">Validated</option>
                    <option value="weakened">Weakened</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 10, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 6 }}>Priority</label>
                  <select value={editForm.priority ?? ""} onChange={e => setEditForm({ ...editForm, priority: e.target.value })} style={sel}>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: 10, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 10 }}>
                  Confidence Score — <span style={{ fontFamily: "monospace", color: C.text }}>{editForm.confidenceScore ?? 0}%</span>
                </label>
                <input
                  type="range"
                  min={0} max={100} step={5}
                  value={editForm.confidenceScore ?? 0}
                  onChange={e => setEditForm({ ...editForm, confidenceScore: Number(e.target.value) })}
                  style={{ width: "100%", accentColor: C.primary }}
                />
                <ConfidenceBar value={editForm.confidenceScore ?? 0} />
              </div>

              <div>
                <label style={{ fontSize: 10, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 6 }}>Rationale / Reasoning</label>
                <textarea
                  rows={5}
                  value={editForm.rationale ?? ""}
                  onChange={e => setEditForm({ ...editForm, rationale: e.target.value })}
                  placeholder="なぜそう考えるか..."
                  style={{ ...fld, resize: "vertical" as const }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
