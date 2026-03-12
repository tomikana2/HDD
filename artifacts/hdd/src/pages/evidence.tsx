import { useState } from "react";
import { useAppState } from "@/hooks/use-app-state";
import { useListSources, useCreateSource, useListExtracts, useCreateExtract } from "@workspace/api-client-react";
import { Database, FileText, Link as LinkIcon, FileAudio, Plus, Quote, Tag, Search } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

const C = {
  bg: "#f8f6f3", white: "#ffffff", text: "#2d2924", muted: "#8b837a",
  border: "#e4dfd8", primary: "#362f29", red: "#b94040", amber: "#b07d2e",
  green: "#3a6b3a",
};

const TYPE_COLORS: Record<string, string> = {
  url: "#3a6b3a", pdf: "#b94040", transcript: "#b07d2e", note: "#8b837a", other: "#8b837a",
};

const EXTRACT_BORDER: Record<string, string> = {
  fact: "#3a6b3a", quote: "#b07d2e", insight: "#362f29",
};

const fld: React.CSSProperties = {
  width: "100%", boxSizing: "border-box" as const,
  background: C.bg, border: `1px solid ${C.border}`, borderRadius: 2,
  padding: "8px 10px", fontSize: 13, color: C.text,
  fontFamily: "'Inter','Noto Sans JP',sans-serif", outline: "none",
};

const sel: React.CSSProperties = { ...fld };

function SourceIcon({ type }: { type: string }) {
  const color = TYPE_COLORS[type] ?? C.muted;
  if (type === "pdf")        return <FileText style={{ width: 13, height: 13, color }} />;
  if (type === "url")        return <LinkIcon style={{ width: 13, height: 13, color }} />;
  if (type === "transcript") return <FileAudio style={{ width: 13, height: 13, color }} />;
  return <FileText style={{ width: 13, height: 13, color }} />;
}

export default function Evidence() {
  const { projectId } = useAppState();
  const queryClient = useQueryClient();
  const [selectedSourceId, setSelectedSourceId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [extractForm, setExtractForm] = useState({ content: "", extractType: "fact" as any, confidence: 80 });

  const { data: sources = [], isLoading } = useListSources(projectId!, { query: { enabled: !!projectId } });
  const { data: allExtracts = [] } = useListExtracts(projectId!, { query: { enabled: !!projectId } });

  const createSourceMutation = useCreateSource({
    mutation: {
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/sources`] });
        setSelectedSourceId(data.id);
      }
    }
  });

  const createExtractMutation = useCreateExtract({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/extracts`] });
        setExtractForm({ content: "", extractType: "fact", confidence: 80 });
      }
    }
  });

  if (!projectId) return null;

  const selectedSource = sources.find(s => s.id === selectedSourceId);
  const sourceExtracts = allExtracts.filter(e => e.sourceId === selectedSourceId);
  const filtered = sources.filter(s => s.title.toLowerCase().includes(search.toLowerCase()));

  const handleExtract = () => {
    if (!selectedSourceId || !extractForm.content) return;
    createExtractMutation.mutate({
      projectId,
      data: { sourceId: selectedSourceId, content: extractForm.content, extractType: extractForm.extractType, confidence: extractForm.confidence }
    });
  };

  return (
    <div style={{ height: "100%", display: "flex", fontFamily: "'Inter','Noto Sans JP',sans-serif", background: C.bg }}>
      {/* Left: source list */}
      <div style={{ width: 280, minWidth: 240, borderRight: `1px solid ${C.border}`, display: "flex", flexDirection: "column", background: C.white }}>
        {/* Header */}
        <div style={{ padding: "14px 14px 10px", borderBottom: `1px solid ${C.border}` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <Database style={{ width: 13, height: 13, color: C.muted }} />
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase", color: C.text }}>EVIDENCE</span>
            </div>
            <button
              onClick={() => createSourceMutation.mutate({ projectId, data: { title: "New Source", sourceType: "url", tags: [] } })}
              style={{
                display: "flex", alignItems: "center", gap: 4,
                padding: "4px 9px", borderRadius: 2, border: `1px solid ${C.border}`,
                background: C.white, color: C.text, cursor: "pointer", fontSize: 11,
              }}
            >
              <Plus style={{ width: 10, height: 10 }} /> 追加
            </button>
          </div>
          <div style={{ position: "relative" }}>
            <Search style={{ position: "absolute", left: 8, top: "50%", transform: "translateY(-50%)", width: 11, height: 11, color: C.muted }} />
            <input placeholder="ソースを検索..." value={search} onChange={e => setSearch(e.target.value)} style={{ ...fld, paddingLeft: 26, fontSize: 12 }} />
          </div>
        </div>

        {/* List */}
        <div style={{ flex: 1, overflowY: "auto", padding: "6px 0" }}>
          {isLoading ? (
            <p style={{ padding: 16, color: C.muted, fontSize: 12, textAlign: "center" }}>読み込み中...</p>
          ) : filtered.map(source => (
            <button
              key={source.id}
              onClick={() => setSelectedSourceId(source.id)}
              style={{
                display: "block", width: "100%", textAlign: "left",
                padding: "10px 14px", background: "none", border: "none", cursor: "pointer",
                borderLeft: selectedSourceId === source.id ? `3px solid ${C.primary}` : "3px solid transparent",
                borderBottom: `1px solid ${C.border}`,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <SourceIcon type={source.sourceType} />
                <span style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.06em", color: TYPE_COLORS[source.sourceType] ?? C.muted, fontWeight: 600 }}>{source.sourceType}</span>
              </div>
              <p style={{ fontSize: 12, fontWeight: 600, color: C.text, lineHeight: 1.4, margin: 0 }}>{source.title}</p>
              {source.tags?.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 3, marginTop: 5 }}>
                  {source.tags.map((tag: string) => (
                    <span key={tag} style={{ display: "flex", alignItems: "center", gap: 2, fontSize: 9, background: C.bg, color: C.muted, padding: "1px 5px", borderRadius: 2 }}>
                      <Tag style={{ width: 8, height: 8 }} /> {tag}
                    </span>
                  ))}
                </div>
              )}
            </button>
          ))}
          {filtered.length === 0 && !isLoading && (
            <p style={{ padding: 16, color: C.muted, fontSize: 12, textAlign: "center" }}>ソースがありません</p>
          )}
        </div>
      </div>

      {/* Right: extracts */}
      <div style={{ flex: 1, overflowY: "auto", padding: "28px 36px", background: C.bg }}>
        {selectedSource ? (
          <div style={{ maxWidth: 680, margin: "0 auto" }}>
            {/* Source header */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <SourceIcon type={selectedSource.sourceType} />
                <span style={{ fontSize: 10, textTransform: "uppercase", color: TYPE_COLORS[selectedSource.sourceType] ?? C.muted, fontWeight: 600, letterSpacing: "0.05em" }}>{selectedSource.sourceType}</span>
                <span style={{ fontSize: 10, color: C.muted }}>• Added {format(new Date(selectedSource.createdAt), "MMM d, yyyy")}</span>
              </div>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: C.text, margin: "0 0 6px" }}>{selectedSource.title}</h2>
              {selectedSource.url && (
                <a href={selectedSource.url} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: C.primary, display: "flex", alignItems: "center", gap: 4, textDecoration: "none" }}>
                  <LinkIcon style={{ width: 11, height: 11 }} /> {selectedSource.url}
                </a>
              )}
            </div>

            {/* Extract form */}
            <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 2, padding: 16, marginBottom: 28 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 12 }}>
                <Quote style={{ width: 13, height: 13, color: C.muted }} />
                <span style={{ fontSize: 11, fontWeight: 700, color: C.text, textTransform: "uppercase", letterSpacing: "0.08em" }}>EXTRACT INSIGHT</span>
              </div>
              <textarea
                rows={3}
                value={extractForm.content}
                onChange={e => setExtractForm({ ...extractForm, content: e.target.value })}
                placeholder="引用や洞察を入力..."
                style={{ ...fld, resize: "vertical" as const, marginBottom: 10 }}
              />
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", gap: 8 }}>
                  <select value={extractForm.extractType} onChange={e => setExtractForm({ ...extractForm, extractType: e.target.value })} style={{ ...sel, width: 110, padding: "5px 8px", fontSize: 12 }}>
                    <option value="fact">Fact</option>
                    <option value="quote">Quote</option>
                    <option value="insight">Insight</option>
                  </select>
                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <label style={{ fontSize: 11, color: C.muted }}>Conf%</label>
                    <input
                      type="number" min={0} max={100}
                      value={extractForm.confidence}
                      onChange={e => setExtractForm({ ...extractForm, confidence: parseInt(e.target.value) })}
                      style={{ ...sel, width: 60, padding: "5px 8px", fontSize: 12 }}
                    />
                  </div>
                </div>
                <button
                  onClick={handleExtract}
                  disabled={createExtractMutation.isPending || !extractForm.content}
                  style={{
                    padding: "6px 14px", borderRadius: 2, border: "none",
                    background: C.primary, color: "#fff", cursor: "pointer", fontSize: 11, fontWeight: 500,
                  }}
                >
                  保存
                </button>
              </div>
            </div>

            {/* Extracts list */}
            <div>
              <p style={{ fontSize: 10, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 12, borderBottom: `1px solid ${C.border}`, paddingBottom: 8 }}>
                SAVED EXTRACTS ({sourceExtracts.length})
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {sourceExtracts.map(extract => (
                  <div key={extract.id} style={{
                    padding: "12px 14px", background: C.white,
                    border: `1px solid ${C.border}`,
                    borderLeft: `3px solid ${EXTRACT_BORDER[extract.extractType] ?? C.muted}`,
                    borderRadius: 2,
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                      <span style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 700, color: EXTRACT_BORDER[extract.extractType] ?? C.muted }}>{extract.extractType}</span>
                      <span style={{ fontSize: 10, color: C.muted, fontFamily: "monospace" }}>Conf: {extract.confidence}%</span>
                    </div>
                    <p style={{ fontSize: 13, color: C.text, lineHeight: 1.6, margin: 0 }}>{extract.content}</p>
                  </div>
                ))}
                {sourceExtracts.length === 0 && (
                  <p style={{ color: C.muted, fontSize: 12, textAlign: "center", padding: "20px 0" }}>まだエクストラクトがありません</p>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: C.muted }}>
            <Database style={{ width: 36, height: 36, marginBottom: 12, opacity: 0.35 }} />
            <p style={{ fontSize: 13 }}>ソースを選択してください</p>
          </div>
        )}
      </div>
    </div>
  );
}
