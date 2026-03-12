import { useState } from "react";
import { useAppState } from "@/hooks/use-app-state";
import { useListSlideDecks, useCreateSlideDeck, useGetSlideDeck, useCreateSlide, useUpdateSlide, useDeleteSlide } from "@workspace/api-client-react";
import { Presentation, Plus, Save, LayoutTemplate, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

const C = {
  bg: "#f8f6f3", white: "#ffffff", text: "#2d2924", muted: "#8b837a",
  border: "#e4dfd8", primary: "#362f29", red: "#b94040",
};

const fld: React.CSSProperties = {
  width: "100%", boxSizing: "border-box" as const,
  background: C.bg, border: `1px solid ${C.border}`, borderRadius: 2,
  padding: "8px 10px", fontSize: 13, color: C.text,
  fontFamily: "'Inter','Noto Sans JP',sans-serif", outline: "none",
};

const sel: React.CSSProperties = { ...fld };

export default function Slides() {
  const { projectId } = useAppState();
  const queryClient = useQueryClient();
  const [selectedSlideId, setSelectedSlideId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [saving, setSaving] = useState(false);

  const { data: decks = [] } = useListSlideDecks(projectId!, { query: { enabled: !!projectId } });
  const activeDeck = decks[0];

  const createDeckMutation = useCreateSlideDeck({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/slide-decks`] }) }
  });

  const { data: deckData, isLoading } = useGetSlideDeck(projectId!, activeDeck?.id!, {
    query: { enabled: !!(projectId && activeDeck?.id) }
  });

  const createSlideMutation = useCreateSlide({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/slide-decks/${activeDeck?.id}`] }) }
  });

  const updateSlideMutation = useUpdateSlide({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/slide-decks/${activeDeck?.id}`] }) }
  });

  const deleteSlideMutation = useDeleteSlide({
    mutation: {
      onSuccess: () => {
        setSelectedSlideId(null);
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/slide-decks/${activeDeck?.id}`] });
      }
    }
  });

  if (!projectId) return null;

  if (decks.length === 0) {
    return (
      <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: C.bg, fontFamily: "'Inter','Noto Sans JP',sans-serif", textAlign: "center", padding: 32 }}>
        <Presentation style={{ width: 48, height: 48, color: C.muted, marginBottom: 16, opacity: 0.5 }} />
        <h2 style={{ fontSize: 20, fontWeight: 700, color: C.text, margin: "0 0 8px" }}>スライドデッキなし</h2>
        <p style={{ fontSize: 13, color: C.muted, maxWidth: 360, lineHeight: 1.7, marginBottom: 20 }}>
          スライドデッキを作成してアウトラインをプレゼンテーションに変換します。
        </p>
        <button
          onClick={() => createDeckMutation.mutate({ projectId, data: { title: "Main Pitch Deck" } })}
          style={{ padding: "8px 20px", borderRadius: 2, border: "none", background: C.primary, color: "#fff", cursor: "pointer", fontSize: 12, fontWeight: 500 }}
        >
          デッキ作成
        </button>
      </div>
    );
  }

  const slides = deckData?.slides ?? [];
  const sortedSlides = [...slides].sort((a, b) => a.slideNo - b.slideNo);
  const selectedSlide = slides.find(s => s.id === selectedSlideId);

  const handleSelect = (slide: any) => {
    setSelectedSlideId(slide.id);
    setEditForm({ ...slide });
  };

  const handleSave = async () => {
    if (!selectedSlide) return;
    setSaving(true);
    try {
      await updateSlideMutation.mutateAsync({
        projectId,
        deckId: activeDeck.id,
        slideId: selectedSlide.id,
        data: {
          title: editForm.title,
          takeaway: editForm.takeaway,
          layoutType: editForm.layoutType,
          bodyContent: editForm.bodyContent,
          speakerNotes: editForm.speakerNotes,
        }
      });
    } finally { setSaving(false); }
  };

  const handleAddSlide = () => {
    const nextNo = sortedSlides.length > 0 ? sortedSlides[sortedSlides.length - 1].slideNo + 1 : 1;
    createSlideMutation.mutate({
      projectId,
      deckId: activeDeck.id,
      data: { slideNo: nextNo, layoutType: "one_column", title: `Slide ${nextNo}` }
    });
  };

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", fontFamily: "'Inter','Noto Sans JP',sans-serif", background: C.bg }}>
      {/* Top bar */}
      <div style={{ padding: "12px 20px", borderBottom: `1px solid ${C.border}`, background: C.white, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Presentation style={{ width: 13, height: 13, color: C.muted }} />
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase", color: C.text }}>{activeDeck.title}</span>
        </div>
        <button
          onClick={handleAddSlide}
          style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 11px", borderRadius: 2, border: `1px solid ${C.border}`, background: C.white, color: C.text, cursor: "pointer", fontSize: 11, fontWeight: 500 }}
        >
          <Plus style={{ width: 11, height: 11 }} /> Add Slide
        </button>
      </div>

      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* Thumbnails */}
        <div style={{ width: 180, minWidth: 160, borderRight: `1px solid ${C.border}`, overflowY: "auto", padding: 12, background: C.white }}>
          {isLoading ? (
            <p style={{ color: C.muted, fontSize: 11, textAlign: "center" }}>読み込み中...</p>
          ) : sortedSlides.map(slide => (
            <div
              key={slide.id}
              onClick={() => handleSelect(slide)}
              style={{ marginBottom: 14, cursor: "pointer", opacity: selectedSlideId === slide.id ? 1 : 0.65 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                <span style={{ fontSize: 9, fontFamily: "monospace", color: C.muted, fontWeight: 700 }}>{String(slide.slideNo).padStart(2, "0")}</span>
                {slide.syncState === "drifted" && <div style={{ width: 6, height: 6, borderRadius: "50%", background: C.red }} />}
              </div>
              <div style={{
                aspectRatio: "16/9", border: `2px solid ${selectedSlideId === slide.id ? C.primary : C.border}`,
                borderRadius: 2, background: C.bg, padding: 6, overflow: "hidden", display: "flex", flexDirection: "column",
                boxShadow: selectedSlideId === slide.id ? "0 2px 8px rgba(44,40,36,0.1)" : "none",
              }}>
                <div style={{ fontSize: 7, fontWeight: 700, lineHeight: 1.3, marginBottom: 4, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as any }}>
                  {slide.takeaway || "No takeaway"}
                </div>
                <div style={{ flex: 1, background: C.white, borderRadius: 1, border: `1px solid ${C.border}`, padding: 3 }}>
                  <div style={{ height: 4, width: "60%", background: C.border, borderRadius: 1, marginBottom: 2 }} />
                  <div style={{ height: 3, width: "100%", background: "#ede9e3", borderRadius: 1, marginBottom: 1 }} />
                  <div style={{ height: 3, width: "80%", background: "#ede9e3", borderRadius: 1 }} />
                </div>
              </div>
            </div>
          ))}
          {sortedSlides.length === 0 && !isLoading && (
            <p style={{ color: C.muted, fontSize: 11, textAlign: "center", padding: "20px 0" }}>スライドなし</p>
          )}
        </div>

        {/* Editor */}
        <div style={{ flex: 1, borderRight: `1px solid ${C.border}`, overflowY: "auto", padding: "24px 32px", background: C.bg, minWidth: 0 }}>
          {selectedSlide ? (
            <div style={{ maxWidth: 620 }}>
              {/* Toolbar */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingBottom: 16, borderBottom: `1px solid ${C.border}`, marginBottom: 22 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <LayoutTemplate style={{ width: 13, height: 13, color: C.muted }} />
                  <select
                    value={editForm.layoutType ?? "one_column"}
                    onChange={e => setEditForm({ ...editForm, layoutType: e.target.value })}
                    style={{ ...sel, width: 150, padding: "4px 8px", fontSize: 11 }}
                  >
                    <option value="title">Title Slide</option>
                    <option value="one_column">One Column</option>
                    <option value="two_column">Two Column</option>
                    <option value="bullet_list">Bullet List</option>
                    <option value="chart">Chart</option>
                    <option value="blank">Blank</option>
                  </select>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    onClick={() => { if (confirm("Delete slide?")) deleteSlideMutation.mutate({ projectId, deckId: activeDeck.id, slideId: selectedSlide.id }); }}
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

              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                <div>
                  <label style={{ fontSize: 10, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 6 }}>Main Takeaway (Lead Message)</label>
                  <textarea
                    rows={3}
                    value={editForm.takeaway ?? ""}
                    onChange={e => setEditForm({ ...editForm, takeaway: e.target.value })}
                    placeholder="このスライドの核心的な主張..."
                    style={{ ...fld, resize: "vertical" as const, fontWeight: 700, fontSize: 15 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 10, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 6 }}>Slide Title</label>
                  <input
                    value={editForm.title ?? ""}
                    onChange={e => setEditForm({ ...editForm, title: e.target.value })}
                    style={fld}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 10, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 6 }}>Body Content</label>
                  <textarea
                    rows={8}
                    value={editForm.bodyContent ?? ""}
                    onChange={e => setEditForm({ ...editForm, bodyContent: e.target.value })}
                    placeholder="スライド本文、箇条書き、チャートの指示..."
                    style={{ ...fld, resize: "vertical" as const, fontFamily: "monospace", fontSize: 12 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 10, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 6 }}>Speaker Notes</label>
                  <textarea
                    rows={4}
                    value={editForm.speakerNotes ?? ""}
                    onChange={e => setEditForm({ ...editForm, speakerNotes: e.target.value })}
                    placeholder="発表者のためのメモ..."
                    style={{ ...fld, resize: "vertical" as const, color: C.muted }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: C.muted }}>
              <Presentation style={{ width: 36, height: 36, marginBottom: 12, opacity: 0.3 }} />
              <p style={{ fontSize: 13 }}>スライドを選択して編集</p>
            </div>
          )}
        </div>

        {/* Preview panel */}
        <div style={{ width: 480, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24, background: C.bg, borderLeft: `1px solid ${C.border}`, overflow: "hidden" }}>
          <p style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: C.muted, marginBottom: 16, textAlign: "center" }}>LIVE PREVIEW</p>
          {selectedSlide ? (
            <div style={{ width: "100%", aspectRatio: "16/9", background: C.white, borderRadius: 2, boxShadow: "0 4px 24px rgba(44,40,36,0.1)", overflow: "hidden", display: "flex", flexDirection: "column" }}>
              <div style={{ padding: "14px 20px", borderBottom: `2px solid ${C.primary}`, background: "#f5f2ee" }}>
                <h2 style={{ fontSize: 13, fontWeight: 700, color: C.text, margin: 0, lineHeight: 1.4 }}>{editForm.takeaway || "Lead Message Here"}</h2>
              </div>
              <div style={{ flex: 1, padding: "12px 20px", display: "flex", flexDirection: "column" }}>
                <h3 style={{ fontSize: 9, fontWeight: 700, color: C.primary, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>{editForm.title || "Slide Title"}</h3>
                <div style={{ flex: 1, fontSize: 10, color: C.text, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                  {editForm.bodyContent || "Body content..."}
                </div>
              </div>
              <div style={{ height: 22, background: "#f5f2ee", borderTop: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 14px" }}>
                <span style={{ fontSize: 7, color: C.muted, fontWeight: 700 }}>CONFIDENTIAL</span>
                <span style={{ fontSize: 7, color: C.muted }}>{editForm.slideNo}</span>
              </div>
            </div>
          ) : (
            <div style={{ width: "100%", aspectRatio: "16/9", border: `2px dashed ${C.border}`, borderRadius: 2, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <p style={{ fontSize: 12, color: C.muted }}>プレビューなし</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
