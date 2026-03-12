import { useState } from "react";
import { useAppState } from "@/hooks/use-app-state";
import { useListInterviews, useCreateInterview, useGetInterview, useUpdateInterview, useUpsertInterviewGuide } from "@workspace/api-client-react";
import { Users, Plus, Calendar, Clock, Save, FileText } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import ReactMarkdown from "react-markdown";

const C = {
  bg: "#f8f6f3", white: "#ffffff", text: "#2d2924", muted: "#8b837a",
  border: "#e4dfd8", primary: "#362f29", red: "#b94040", amber: "#b07d2e",
  green: "#3a6b3a",
};

const STATUS_COLORS: Record<string, string> = {
  scheduled: C.amber, completed: C.green, cancelled: C.muted, in_progress: C.amber,
};

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <span style={{
      display: "inline-block", padding: "1px 6px", borderRadius: 2,
      fontSize: 9, fontWeight: 700, letterSpacing: "0.05em",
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

export default function Interviews() {
  const { projectId } = useAppState();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isEditingGuide, setIsEditingGuide] = useState(false);
  const [guideMd, setGuideMd] = useState("");

  const { data: items = [] } = useListInterviews(projectId!, { query: { enabled: !!projectId } });

  const createMutation = useCreateInterview({
    mutation: {
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/interviews`] });
        setSelectedId(data.id);
      }
    }
  });

  const { data: detailData } = useGetInterview(projectId!, selectedId!, {
    query: {
      enabled: !!(projectId && selectedId),
      onSuccess: (d: any) => { if (d?.guide?.contentMd) setGuideMd(d.guide.contentMd); }
    }
  } as any);

  const updateMutation = useUpdateInterview({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/interviews/${selectedId}`] }) }
  });

  const upsertGuideMutation = useUpsertInterviewGuide({
    mutation: { onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/interviews/${selectedId}`] });
      setIsEditingGuide(false);
    }}
  });

  if (!projectId) return null;

  return (
    <div style={{ height: "100%", display: "flex", fontFamily: "'Inter','Noto Sans JP',sans-serif", background: C.bg }}>
      {/* Left list */}
      <div style={{ width: 280, minWidth: 240, borderRight: `1px solid ${C.border}`, display: "flex", flexDirection: "column", background: C.white }}>
        <div style={{ padding: "14px 14px 10px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <Users style={{ width: 13, height: 13, color: C.muted }} />
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase", color: C.text }}>INTERVIEWS</span>
          </div>
          <button
            onClick={() => createMutation.mutate({ projectId, data: { title: "New Interview" } })}
            style={{ display: "flex", alignItems: "center", gap: 4, padding: "4px 9px", borderRadius: 2, border: `1px solid ${C.border}`, background: C.white, color: C.text, cursor: "pointer", fontSize: 11 }}
          >
            <Plus style={{ width: 10, height: 10 }} /> 追加
          </button>
        </div>

        <div style={{ flex: 1, overflowY: "auto" }}>
          {items.map(item => (
            <button
              key={item.id}
              onClick={() => setSelectedId(item.id)}
              style={{
                display: "block", width: "100%", textAlign: "left",
                padding: "10px 14px", background: "none", border: "none", cursor: "pointer",
                borderLeft: selectedId === item.id ? `3px solid ${C.primary}` : "3px solid transparent",
                borderBottom: `1px solid ${C.border}`,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontSize: 9, color: C.muted, fontFamily: "monospace" }}>INT-{item.id}</span>
                <Badge label={item.status ?? "scheduled"} color={STATUS_COLORS[item.status ?? "scheduled"] ?? C.muted} />
              </div>
              <p style={{ fontSize: 12, fontWeight: 600, color: C.text, margin: "0 0 4px" }}>{item.title}</p>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <Calendar style={{ width: 10, height: 10, color: C.muted }} />
                <span style={{ fontSize: 10, color: C.muted }}>
                  {item.scheduledAt ? format(new Date(item.scheduledAt), "MMM d, yyyy") : "Unscheduled"}
                </span>
              </div>
            </button>
          ))}
          {items.length === 0 && (
            <p style={{ padding: "24px 16px", color: C.muted, fontSize: 12, textAlign: "center" }}>インタビューなし</p>
          )}
        </div>
      </div>

      {/* Right detail */}
      <div style={{ flex: 1, overflowY: "auto", padding: "28px 36px", background: C.bg }}>
        {selectedId && detailData ? (
          <div style={{ maxWidth: 720, margin: "0 auto" }}>
            {/* Header */}
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 24 }}>
              <div>
                <h2 style={{ fontSize: 20, fontWeight: 700, color: C.text, margin: "0 0 8px" }}>{detailData.title}</h2>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 5, padding: "3px 9px", background: C.white, border: `1px solid ${C.border}`, borderRadius: 2 }}>
                    <Users style={{ width: 11, height: 11, color: C.muted }} />
                    <span style={{ fontSize: 11, color: C.text }}>{detailData.intervieweeName || "Unassigned"} ({detailData.intervieweeRole || "Role"})</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                    <Clock style={{ width: 11, height: 11, color: C.muted }} />
                    <Badge label={detailData.status ?? "scheduled"} color={STATUS_COLORS[detailData.status ?? "scheduled"] ?? C.muted} />
                  </div>
                </div>
              </div>
              {detailData.status !== "completed" && (
                <button
                  onClick={() => updateMutation.mutate({ projectId, interviewId: selectedId, data: { status: "completed" } })}
                  style={{ padding: "7px 14px", borderRadius: 2, border: `1px solid ${C.border}`, background: C.white, color: C.text, cursor: "pointer", fontSize: 11 }}
                >
                  完了にする
                </button>
              )}
            </div>

            {/* Objective */}
            <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 2, padding: 16, marginBottom: 20 }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>OBJECTIVE</p>
              <textarea
                rows={3}
                defaultValue={detailData.objective ?? ""}
                placeholder="どの仮説をテストするか..."
                onBlur={e => updateMutation.mutate({ projectId, interviewId: selectedId, data: { objective: e.target.value } })}
                style={{ ...fld, resize: "vertical" as const }}
              />
            </div>

            {/* Guide */}
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <FileText style={{ width: 13, height: 13, color: C.muted }} />
                  <p style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.08em" }}>INTERVIEW GUIDE</p>
                </div>
                <button
                  onClick={() => {
                    if (isEditingGuide) {
                      upsertGuideMutation.mutate({ projectId, interviewId: selectedId, data: { contentMd: guideMd } });
                    } else {
                      if (detailData.guide?.contentMd) setGuideMd(detailData.guide.contentMd);
                      setIsEditingGuide(true);
                    }
                  }}
                  style={{
                    display: "flex", alignItems: "center", gap: 5,
                    padding: "5px 12px", borderRadius: 2,
                    border: isEditingGuide ? "none" : `1px solid ${C.border}`,
                    background: isEditingGuide ? C.primary : C.white,
                    color: isEditingGuide ? "#fff" : C.text, cursor: "pointer", fontSize: 11,
                  }}
                >
                  {isEditingGuide ? <><Save style={{ width: 11, height: 11 }} /> 保存</> : "編集"}
                </button>
              </div>

              {isEditingGuide ? (
                <textarea
                  rows={20}
                  value={guideMd}
                  onChange={e => setGuideMd(e.target.value)}
                  style={{ ...fld, fontFamily: "monospace", fontSize: 12, resize: "vertical" as const }}
                />
              ) : (
                <div style={{
                  minHeight: 300, background: C.white, border: `1px solid ${C.border}`, borderRadius: 2,
                  padding: "16px 20px", fontSize: 13, color: C.text, lineHeight: 1.7,
                }}>
                  <ReactMarkdown>{detailData.guide?.contentMd ?? "*ガイドなし。編集から追加できます。*"}</ReactMarkdown>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: C.muted }}>
            <Users style={{ width: 36, height: 36, marginBottom: 12, opacity: 0.35 }} />
            <p style={{ fontSize: 13 }}>インタビューを選択してください</p>
          </div>
        )}
      </div>
    </div>
  );
}
