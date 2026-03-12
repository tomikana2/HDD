import { useState } from "react";
import { useAppState } from "@/hooks/use-app-state";
import { useListOutlines, useCreateOutline, useGetOutline, useCreateOutlineBlock, useUpdateOutlineBlock, useDeleteOutlineBlock } from "@workspace/api-client-react";
import { AlignLeft, Plus, AlertTriangle, Save, Trash2, FileText } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const C = {
  bg: "#f8f6f3", white: "#ffffff", text: "#2d2924", muted: "#8b837a",
  border: "#e4dfd8", primary: "#362f29", red: "#b94040", amber: "#b07d2e",
  green: "#3a6b3a",
};

const STRENGTH_COLORS: Record<string, string> = {
  strong: C.green, moderate: C.amber, weak: "#c07430", missing: C.red,
};

const fld: React.CSSProperties = {
  width: "100%", boxSizing: "border-box" as const,
  background: C.bg, border: `1px solid ${C.border}`, borderRadius: 2,
  padding: "8px 10px", fontSize: 13, color: C.text,
  fontFamily: "'Inter','Noto Sans JP',sans-serif", outline: "none",
};

const sel: React.CSSProperties = { ...fld };

export default function Outline() {
  const { projectId } = useAppState();
  const queryClient = useQueryClient();
  const [selectedBlockId, setSelectedBlockId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [saving, setSaving] = useState(false);

  const { data: outlines = [] } = useListOutlines(projectId!, { query: { enabled: !!projectId } });
  const activeOutline = outlines[0];

  const createOutlineMutation = useCreateOutline({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/outlines`] }) }
  });

  const { data: outlineData, isLoading } = useGetOutline(projectId!, activeOutline?.id!, {
    query: { enabled: !!(projectId && activeOutline?.id) }
  });

  const createBlockMutation = useCreateOutlineBlock({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/outlines/${activeOutline?.id}`] }) }
  });

  const updateBlockMutation = useUpdateOutlineBlock({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/outlines/${activeOutline?.id}`] }) }
  });

  const deleteBlockMutation = useDeleteOutlineBlock({
    mutation: {
      onSuccess: () => {
        setSelectedBlockId(null);
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/outlines/${activeOutline?.id}`] });
      }
    }
  });

  if (!projectId) return null;

  if (outlines.length === 0) {
    return (
      <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: C.bg, fontFamily: "'Inter','Noto Sans JP',sans-serif", textAlign: "center", padding: 32 }}>
        <div style={{ width: 56, height: 56, borderRadius: "50%", background: C.white, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
          <AlignLeft style={{ width: 24, height: 24, color: C.muted }} />
        </div>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: C.text, margin: "0 0 8px" }}>Story Outline</h2>
        <p style={{ fontSize: 13, color: C.muted, maxWidth: 400, lineHeight: 1.7, marginBottom: 20 }}>
          アウトラインはデリバラブルの骨格です。ナラティブ構造を作成しましょう。
        </p>
        <button
          onClick={() => createOutlineMutation.mutate({ projectId, data: { title: "Main Story Outline", description: "" } })}
          style={{ padding: "8px 20px", borderRadius: 2, border: "none", background: C.primary, color: "#fff", cursor: "pointer", fontSize: 12, fontWeight: 500 }}
        >
          アウトライン作成
        </button>
      </div>
    );
  }

  const blocks = outlineData?.blocks ?? [];
  const sortedBlocks = [...blocks].sort((a, b) => a.sortOrder - b.sortOrder);
  const selectedBlock = blocks.find(b => b.id === selectedBlockId);

  const handleSelect = (block: any) => {
    setSelectedBlockId(block.id);
    setEditForm({ ...block });
  };

  const handleSave = async () => {
    if (!selectedBlock) return;
    setSaving(true);
    try {
      await updateBlockMutation.mutateAsync({
        projectId,
        outlineId: activeOutline.id,
        blockId: selectedBlock.id,
        data: {
          heading: editForm.heading,
          keyMessage: editForm.keyMessage,
          bodyMd: editForm.bodyMd,
          blockType: editForm.blockType,
          evidenceStrength: editForm.evidenceStrength,
        }
      });
    } finally { setSaving(false); }
  };

  const handleAddBlock = () => {
    createBlockMutation.mutate({
      projectId,
      outlineId: activeOutline.id,
      data: { blockType: "section", sortOrder: blocks.length * 10, heading: "New Section" }
    });
  };

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", fontFamily: "'Inter','Noto Sans JP',sans-serif", background: C.bg }}>
      {/* Top bar */}
      <div style={{ padding: "12px 20px", borderBottom: `1px solid ${C.border}`, background: C.white, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <AlignLeft style={{ width: 13, height: 13, color: C.muted }} />
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase", color: C.text }}>{activeOutline.title}</span>
        </div>
        <button
          onClick={handleAddBlock}
          style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 11px", borderRadius: 2, border: `1px solid ${C.border}`, background: C.white, color: C.text, cursor: "pointer", fontSize: 11, fontWeight: 500 }}
        >
          <Plus style={{ width: 11, height: 11 }} /> Add Block
        </button>
      </div>

      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* Left: tree */}
        <div style={{ width: 280, minWidth: 240, borderRight: `1px solid ${C.border}`, overflowY: "auto", background: C.white, padding: "8px 0" }}>
          {isLoading ? (
            <p style={{ padding: 16, color: C.muted, fontSize: 12, textAlign: "center" }}>読み込み中...</p>
          ) : sortedBlocks.map(block => (
            <button
              key={block.id}
              onClick={() => handleSelect(block)}
              style={{
                display: "block", width: "100%", textAlign: "left",
                padding: "10px 14px", background: "none", border: "none", cursor: "pointer",
                borderLeft: selectedBlockId === block.id ? `3px solid ${C.primary}` : "3px solid transparent",
                borderBottom: `1px solid ${C.border}`,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: C.muted, background: C.bg, padding: "1px 5px", borderRadius: 2 }}>{block.blockType}</span>
                  {block.syncState === "drifted" && <AlertTriangle style={{ width: 11, height: 11, color: C.red }} />}
                </div>
                {block.evidenceStrength && (
                  <div style={{ width: 7, height: 7, borderRadius: "50%", background: STRENGTH_COLORS[block.evidenceStrength] ?? C.muted, flexShrink: 0 }} title={`Evidence: ${block.evidenceStrength}`} />
                )}
              </div>
              <p style={{ fontSize: 12, fontWeight: 600, color: selectedBlockId === block.id ? C.primary : C.text, margin: "0 0 3px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {block.heading || "Untitled"}
              </p>
              {block.keyMessage && (
                <p style={{ fontSize: 10, color: C.muted, margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{block.keyMessage}</p>
              )}
            </button>
          ))}
          {sortedBlocks.length === 0 && !isLoading && (
            <p style={{ padding: 24, color: C.muted, fontSize: 12, textAlign: "center", borderWidth: 1, borderStyle: "dashed", borderColor: C.border, margin: 14, borderRadius: 2 }}>ブロックなし</p>
          )}
        </div>

        {/* Right: editor */}
        <div style={{ flex: 1, overflowY: "auto", padding: "28px 36px", background: C.bg }}>
          {selectedBlock ? (
            <div style={{ maxWidth: 860, margin: "0 auto" }}>
              {/* Toolbar */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingBottom: 16, borderBottom: `1px solid ${C.border}`, marginBottom: 24 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <select
                    value={editForm.blockType ?? "section"}
                    onChange={e => setEditForm({ ...editForm, blockType: e.target.value })}
                    style={{ ...sel, width: 110, padding: "4px 8px", fontSize: 11 }}
                  >
                    <option value="chapter">Chapter</option>
                    <option value="section">Section</option>
                    <option value="point">Point</option>
                  </select>
                  {selectedBlock.syncState === "drifted" && (
                    <span style={{ fontSize: 10, color: C.red, fontWeight: 600, border: `1px solid ${C.red}`, padding: "1px 6px", borderRadius: 2 }}>DRIFTED</span>
                  )}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    onClick={() => { if (confirm("Delete this block?")) deleteBlockMutation.mutate({ projectId, outlineId: activeOutline.id, blockId: selectedBlock.id }); }}
                    style={{ padding: "5px 9px", borderRadius: 2, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", color: C.red }}
                  >
                    <Trash2 style={{ width: 12, height: 12 }} />
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 12px", borderRadius: 2, border: "none", background: C.primary, color: "#fff", cursor: "pointer", fontSize: 11 }}
                  >
                    <Save style={{ width: 11, height: 11 }} />
                    {saving ? "保存中..." : "保存"}
                  </button>
                </div>
              </div>

              {/* Fields */}
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                <div>
                  <label style={{ fontSize: 10, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 6 }}>Heading</label>
                  <input
                    value={editForm.heading ?? ""}
                    onChange={e => setEditForm({ ...editForm, heading: e.target.value })}
                    placeholder="見出し..."
                    style={{ ...fld, fontSize: 18, fontWeight: 700 }}
                  />
                </div>

                <div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                    <label style={{ fontSize: 10, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase" }}>Key Message / Claim</label>
                    <span style={{ fontSize: 9, color: C.primary, background: "#f0ede8", padding: "1px 7px", borderRadius: 10 }}>スライドのテイクアウェイに直結</span>
                  </div>
                  <textarea
                    rows={2}
                    value={editForm.keyMessage ?? ""}
                    onChange={e => setEditForm({ ...editForm, keyMessage: e.target.value })}
                    placeholder="このブロックで最も重要な主張は？"
                    style={{ ...fld, resize: "vertical" as const, fontWeight: 600 }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, padding: 16, background: C.white, border: `1px solid ${C.border}`, borderRadius: 2 }}>
                  <div>
                    <label style={{ fontSize: 10, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 6 }}>Evidence Strength</label>
                    <select value={editForm.evidenceStrength ?? "moderate"} onChange={e => setEditForm({ ...editForm, evidenceStrength: e.target.value })} style={sel}>
                      <option value="strong">Strong (Primary data)</option>
                      <option value="moderate">Moderate (Secondary)</option>
                      <option value="weak">Weak (Anecdotal)</option>
                      <option value="missing">Missing</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: 10, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 8 }}>Body Content (Markdown)</label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, height: 420 }}>
                    <textarea
                      value={editForm.bodyMd ?? ""}
                      onChange={e => setEditForm({ ...editForm, bodyMd: e.target.value })}
                      placeholder="マークダウンで詳細コンテンツを記述..."
                      style={{ ...fld, height: "100%", resize: "none", fontFamily: "monospace", fontSize: 12 }}
                    />
                    <div style={{
                      height: "100%", overflowY: "auto",
                      background: C.white, border: `1px solid ${C.border}`, borderRadius: 2,
                      padding: "14px 18px", fontSize: 13, color: C.text, lineHeight: 1.7,
                    }}>
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{editForm.bodyMd || "*プレビューはここに表示されます*"}</ReactMarkdown>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: C.muted }}>
              <FileText style={{ width: 36, height: 36, marginBottom: 12, opacity: 0.3 }} />
              <p style={{ fontSize: 13 }}>ブロックを選択して編集</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
