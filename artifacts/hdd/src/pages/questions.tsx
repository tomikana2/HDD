import { useState } from "react";
import { useAppState } from "@/hooks/use-app-state";
import { useListResearchQuestions, useCreateResearchQuestion, useUpdateResearchQuestion, useDeleteResearchQuestion } from "@workspace/api-client-react";
import { Plus, Search, HelpCircle, Save, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

const C = {
  bg: "#f8f6f3", white: "#ffffff", text: "#2d2924", muted: "#8b837a",
  border: "#e4dfd8", primary: "#362f29", red: "#b94040", amber: "#b07d2e",
  green: "#3a6b3a",
};

const STATUS_COLORS: Record<string, string> = {
  open: "#3a6b3a", in_progress: "#b07d2e", answered: "#3a6b3a", blocked: "#b94040",
};

const PRIORITY_COLORS: Record<string, string> = {
  high: "#b94040", medium: "#b07d2e", low: "#8b837a",
};

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <span style={{
      display: "inline-block", padding: "1px 7px", borderRadius: 2,
      fontSize: 10, fontWeight: 600, letterSpacing: "0.04em",
      color: color, border: `1px solid ${color}`, background: "transparent",
      textTransform: "uppercase" as const,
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

export default function Questions() {
  const { projectId } = useAppState();
  const queryClient = useQueryClient();
  const [selectedRqId, setSelectedRqId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [editForm, setEditForm] = useState<any>({});
  const [saving, setSaving] = useState(false);

  const { data: rqs = [], isLoading } = useListResearchQuestions(projectId!, {
    query: { enabled: !!projectId }
  });

  const createMutation = useCreateResearchQuestion({
    mutation: {
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/research-questions`] });
        setSelectedRqId(data.id);
        setEditForm({ ...data });
      }
    }
  });

  const updateMutation = useUpdateResearchQuestion({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/research-questions`] })
    }
  });

  const deleteMutation = useDeleteResearchQuestion({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/research-questions`] });
        setSelectedRqId(null);
        setEditForm({});
      }
    }
  });

  if (!projectId) return null;

  const filteredRqs = rqs.filter(rq => rq.title.toLowerCase().includes(search.toLowerCase()));
  const selectedRq = rqs.find(rq => rq.id === selectedRqId);

  const handleSelect = (rq: any) => {
    setSelectedRqId(rq.id);
    setEditForm({ ...rq });
  };

  const handleSave = async () => {
    if (!selectedRq) return;
    setSaving(true);
    try {
      await updateMutation.mutateAsync({
        projectId,
        rqId: selectedRq.id,
        data: {
          title: editForm.title,
          description: editForm.description,
          priority: editForm.priority,
          status: editForm.status,
          answerSummary: editForm.answerSummary,
        }
      });
    } finally { setSaving(false); }
  };

  return (
    <div style={{ height: "100%", display: "flex", fontFamily: "'Inter','Noto Sans JP',sans-serif", background: C.bg }}>
      {/* Left list */}
      <div style={{ width: 300, minWidth: 260, borderRight: `1px solid ${C.border}`, display: "flex", flexDirection: "column", background: C.white }}>
        {/* Header */}
        <div style={{ padding: "16px 16px 12px", borderBottom: `1px solid ${C.border}` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <HelpCircle style={{ width: 15, height: 15, color: C.muted }} />
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.09em", color: C.text, textTransform: "uppercase" }}>RESEARCH QUESTIONS</span>
            </div>
            <button
              onClick={() => createMutation.mutate({ projectId, data: { title: "New Research Question", priority: "medium", status: "open" } })}
              disabled={createMutation.isPending}
              style={{
                display: "flex", alignItems: "center", gap: 4,
                padding: "5px 10px", borderRadius: 2, border: `1px solid ${C.border}`,
                background: C.white, color: C.text, cursor: "pointer", fontSize: 11, fontWeight: 500,
              }}
            >
              <Plus style={{ width: 11, height: 11 }} /> 追加
            </button>
          </div>
          <div style={{ position: "relative" }}>
            <Search style={{ position: "absolute", left: 9, top: "50%", transform: "translateY(-50%)", width: 12, height: 12, color: C.muted }} />
            <input
              placeholder="検索..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ ...fld, paddingLeft: 28, fontSize: 12 }}
            />
          </div>
        </div>

        {/* List */}
        <div style={{ flex: 1, overflowY: "auto", padding: "8px 0" }}>
          {isLoading ? (
            <p style={{ padding: "24px 16px", color: C.muted, fontSize: 12, textAlign: "center" }}>読み込み中...</p>
          ) : filteredRqs.length === 0 ? (
            <p style={{ padding: "24px 16px", color: C.muted, fontSize: 12, textAlign: "center" }}>見つかりません</p>
          ) : filteredRqs.map(rq => (
            <button
              key={rq.id}
              onClick={() => handleSelect(rq)}
              style={{
                display: "block", width: "100%", textAlign: "left",
                padding: "10px 16px", background: "none", border: "none", cursor: "pointer",
                borderLeft: selectedRqId === rq.id ? `3px solid ${C.primary}` : "3px solid transparent",
                borderBottom: `1px solid ${C.border}`,
                transition: "background 0.1s",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontSize: 10, color: C.muted, fontFamily: "monospace" }}>{rq.code || `RQ-${rq.id}`}</span>
                <Badge label={rq.status} color={STATUS_COLORS[rq.status] ?? C.muted} />
              </div>
              <p style={{ fontSize: 12, fontWeight: 600, color: C.text, lineHeight: 1.4, margin: "0 0 5px" }}>{rq.title}</p>
              <Badge label={rq.priority} color={PRIORITY_COLORS[rq.priority] ?? C.muted} />
            </button>
          ))}
        </div>
      </div>

      {/* Right editor */}
      <div style={{ flex: 1, overflowY: "auto", padding: "32px 40px", background: C.bg }}>
        {selectedRq ? (
          <div style={{ maxWidth: 680, margin: "0 auto" }}>
            {/* Toolbar */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 10, color: C.muted, fontFamily: "monospace", background: C.white, border: `1px solid ${C.border}`, borderRadius: 2, padding: "2px 7px" }}>
                  {selectedRq.code || `RQ-${selectedRq.id}`}
                </span>
                <Badge label={editForm.status ?? selectedRq.status} color={STATUS_COLORS[editForm.status ?? selectedRq.status] ?? C.muted} />
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={() => { if (confirm("削除しますか？")) deleteMutation.mutate({ projectId, rqId: selectedRq.id }); }}
                  style={{ padding: "6px 10px", borderRadius: 2, border: `1px solid ${C.border}`, background: C.white, cursor: "pointer", color: C.red }}
                >
                  <Trash2 style={{ width: 13, height: 13 }} />
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  style={{
                    display: "flex", alignItems: "center", gap: 6,
                    padding: "6px 14px", borderRadius: 2, border: "none",
                    background: C.primary, color: "#fff", cursor: "pointer", fontSize: 12, fontWeight: 500,
                  }}
                >
                  <Save style={{ width: 12, height: 12 }} />
                  {saving ? "保存中..." : "保存"}
                </button>
              </div>
            </div>

            {/* Fields */}
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div>
                <label style={{ fontSize: 10, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 6 }}>Question Title</label>
                <input
                  value={editForm.title ?? ""}
                  onChange={e => setEditForm({ ...editForm, title: e.target.value })}
                  style={{ ...fld, fontSize: 15, fontWeight: 600, padding: "10px 12px" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={{ fontSize: 10, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 6 }}>Status</label>
                  <select value={editForm.status ?? ""} onChange={e => setEditForm({ ...editForm, status: e.target.value })} style={sel}>
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="answered">Answered</option>
                    <option value="blocked">Blocked</option>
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
                <label style={{ fontSize: 10, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 6 }}>Description &amp; Context</label>
                <textarea
                  rows={4}
                  value={editForm.description ?? ""}
                  onChange={e => setEditForm({ ...editForm, description: e.target.value })}
                  placeholder="なぜこのリサーチクエスチョンが重要か..."
                  style={{ ...fld, resize: "vertical" as const }}
                />
              </div>

              {editForm.status === "answered" && (
                <div>
                  <label style={{ fontSize: 10, fontWeight: 700, color: C.green, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 6 }}>Answer Summary</label>
                  <textarea
                    rows={5}
                    value={editForm.answerSummary ?? ""}
                    onChange={e => setEditForm({ ...editForm, answerSummary: e.target.value })}
                    placeholder="このRQへの最終的な回答をまとめる..."
                    style={{ ...fld, resize: "vertical" as const, borderColor: C.green }}
                  />
                </div>
              )}
            </div>
          </div>
        ) : (
          <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: C.muted }}>
            <HelpCircle style={{ width: 36, height: 36, marginBottom: 12, opacity: 0.35 }} />
            <p style={{ fontSize: 13 }}>質問を選択してください</p>
          </div>
        )}
      </div>
    </div>
  );
}
