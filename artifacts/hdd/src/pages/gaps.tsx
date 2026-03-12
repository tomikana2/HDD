import { useState } from "react";
import { useAppState } from "@/hooks/use-app-state";
import { useListGaps, useCreateGap, useUpdateGap, useListTasks, useCreateTask, useUpdateTask } from "@workspace/api-client-react";
import { Target, Plus, CheckCircle2, Circle, ListTodo, ChevronRight } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

const C = {
  bg: "#f8f6f3", white: "#ffffff", text: "#2d2924", muted: "#8b837a",
  border: "#e4dfd8", primary: "#362f29", red: "#b94040", amber: "#b07d2e",
  green: "#3a6b3a",
};

const SEV_COLORS: Record<string, string> = {
  critical: "#b94040", high: "#b94040", medium: "#b07d2e", low: "#8b837a",
};

const STATUS_COLORS: Record<string, string> = {
  open: "#3a6b3a", identified: "#b07d2e", resolved: "#8b837a", closed: "#8b837a",
  todo: "#8b837a", doing: "#b07d2e", done: "#3a6b3a", cancelled: "#8b837a",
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
  padding: "7px 10px", fontSize: 12, color: C.text,
  fontFamily: "'Inter','Noto Sans JP',sans-serif", outline: "none",
};

const sel: React.CSSProperties = { ...fld };

export default function Gaps() {
  const { projectId } = useAppState();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"gaps" | "tasks">("gaps");
  const [selectedGapId, setSelectedGapId] = useState<number | null>(null);
  const [showGapForm, setShowGapForm] = useState(false);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [gapForm, setGapForm] = useState({ title: "", description: "", gapType: "evidence" as const, severity: "medium" as const });
  const [taskForm, setTaskForm] = useState({ title: "", description: "", taskType: "research" as const });

  const { data: gaps = [] } = useListGaps(projectId!, { query: { enabled: !!projectId } });
  const { data: tasks = [] } = useListTasks(projectId!, { query: { enabled: !!projectId } });

  const createGapMutation = useCreateGap({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/gaps`] });
        setShowGapForm(false);
        setGapForm({ title: "", description: "", gapType: "evidence", severity: "medium" });
      }
    }
  });

  const updateGapMutation = useUpdateGap({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/gaps`] }) }
  });

  const createTaskMutation = useCreateTask({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/tasks`] });
        setShowTaskForm(false);
        setTaskForm({ title: "", description: "", taskType: "research" });
      }
    }
  });

  const updateTaskMutation = useUpdateTask({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/tasks`] }) }
  });

  if (!projectId) return null;

  const openGaps = gaps.filter(g => g.status !== "resolved" && g.status !== "closed");
  const closedGaps = gaps.filter(g => g.status === "resolved" || g.status === "closed");
  const openTasks = tasks.filter(t => t.status !== "done" && t.status !== "cancelled");
  const doneTasks = tasks.filter(t => t.status === "done" || t.status === "cancelled");

  const selectedGap = gaps.find(g => g.id === selectedGapId);
  const relatedTasks = selectedGap ? tasks.filter(t => t.gapId === selectedGap.id) : [];

  const tabBtn = (id: "gaps" | "tasks", label: string, count: number) => (
    <button
      onClick={() => setTab(id)}
      style={{
        flex: 1, padding: "7px 0", fontSize: 11, fontWeight: 600,
        background: tab === id ? C.white : "none", border: "none",
        borderBottom: tab === id ? `2px solid ${C.primary}` : "2px solid transparent",
        color: tab === id ? C.text : C.muted, cursor: "pointer",
        letterSpacing: "0.04em",
      }}
    >
      {label} ({count})
    </button>
  );

  return (
    <div style={{ height: "100%", display: "flex", fontFamily: "'Inter','Noto Sans JP',sans-serif", background: C.bg }}>
      {/* Sidebar */}
      <div style={{ width: 280, minWidth: 240, borderRight: `1px solid ${C.border}`, display: "flex", flexDirection: "column", background: C.white }}>
        {/* Tabs */}
        <div style={{ display: "flex", borderBottom: `1px solid ${C.border}` }}>
          {tabBtn("gaps", "GAPS", openGaps.length)}
          {tabBtn("tasks", "TASKS", openTasks.length)}
        </div>

        {/* List */}
        <div style={{ flex: 1, overflowY: "auto", padding: "6px 0" }}>
          {tab === "gaps" && (
            <>
              {openGaps.map(gap => (
                <button
                  key={gap.id}
                  onClick={() => setSelectedGapId(gap.id)}
                  style={{
                    display: "block", width: "100%", textAlign: "left",
                    padding: "10px 14px", background: "none", border: "none", cursor: "pointer",
                    borderLeft: selectedGapId === gap.id ? `3px solid ${C.primary}` : "3px solid transparent",
                    borderBottom: `1px solid ${C.border}`,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                    <Target style={{ width: 11, height: 11, color: C.red }} />
                    <Badge label={gap.severity ?? "medium"} color={SEV_COLORS[gap.severity ?? "medium"]} />
                  </div>
                  <p style={{ fontSize: 12, fontWeight: 600, color: C.text, lineHeight: 1.4, margin: "0 0 4px" }}>{gap.title}</p>
                  <Badge label={gap.status} color={STATUS_COLORS[gap.status] ?? C.muted} />
                </button>
              ))}
              {closedGaps.length > 0 && (
                <div style={{ padding: "12px 14px 4px" }}>
                  <p style={{ fontSize: 9, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>RESOLVED ({closedGaps.length})</p>
                  {closedGaps.map(gap => (
                    <button
                      key={gap.id}
                      onClick={() => setSelectedGapId(gap.id)}
                      style={{ display: "block", width: "100%", textAlign: "left", padding: "6px 0", background: "none", border: "none", cursor: "pointer" }}
                    >
                      <p style={{ fontSize: 11, color: C.muted, margin: 0 }}>{gap.title}</p>
                    </button>
                  ))}
                </div>
              )}
              {openGaps.length === 0 && closedGaps.length === 0 && (
                <div style={{ padding: "28px 0", textAlign: "center" }}>
                  <Target style={{ width: 28, height: 28, color: C.border, margin: "0 auto 8px" }} />
                  <p style={{ fontSize: 12, color: C.muted }}>ギャップなし</p>
                </div>
              )}
            </>
          )}

          {tab === "tasks" && (
            <>
              {openTasks.map(task => (
                <div key={task.id} style={{ padding: "10px 14px", borderBottom: `1px solid ${C.border}` }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                    <button
                      onClick={() => updateTaskMutation.mutate({ projectId, taskId: task.id, data: { status: "done" } })}
                      style={{ background: "none", border: "none", cursor: "pointer", padding: 0, marginTop: 1 }}
                    >
                      <Circle style={{ width: 13, height: 13, color: C.muted }} />
                    </button>
                    <div>
                      <p style={{ fontSize: 12, fontWeight: 600, color: C.text, margin: "0 0 4px" }}>{task.title}</p>
                      <Badge label={task.status} color={STATUS_COLORS[task.status] ?? C.muted} />
                    </div>
                  </div>
                </div>
              ))}
              {doneTasks.length > 0 && (
                <div style={{ padding: "10px 14px 4px" }}>
                  <p style={{ fontSize: 9, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>DONE ({doneTasks.length})</p>
                  {doneTasks.map(task => (
                    <div key={task.id} style={{ display: "flex", alignItems: "center", gap: 7, padding: "5px 0" }}>
                      <CheckCircle2 style={{ width: 12, height: 12, color: C.green, flexShrink: 0 }} />
                      <p style={{ fontSize: 11, color: C.muted, margin: 0 }}>{task.title}</p>
                    </div>
                  ))}
                </div>
              )}
              {openTasks.length === 0 && doneTasks.length === 0 && (
                <div style={{ padding: "28px 0", textAlign: "center" }}>
                  <ListTodo style={{ width: 28, height: 28, color: C.border, margin: "0 auto 8px" }} />
                  <p style={{ fontSize: 12, color: C.muted }}>タスクなし</p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer add button */}
        <div style={{ padding: 12, borderTop: `1px solid ${C.border}` }}>
          <button
            onClick={() => { tab === "gaps" ? setShowGapForm(true) : setShowTaskForm(true); }}
            style={{
              display: "flex", alignItems: "center", justifyContent: "center", gap: 5,
              width: "100%", padding: "7px 0", borderRadius: 2,
              border: `1px solid ${C.border}`, background: C.white, color: C.text,
              cursor: "pointer", fontSize: 11, fontWeight: 500,
            }}
          >
            <Plus style={{ width: 11, height: 11 }} />
            {tab === "gaps" ? "New Gap" : "New Task"}
          </button>
        </div>
      </div>

      {/* Main content */}
      <div style={{ flex: 1, overflowY: "auto", padding: "28px 36px", background: C.bg }}>
        {/* Gap create form */}
        {showGapForm && tab === "gaps" && (
          <div style={{ maxWidth: 500, background: C.white, border: `1px solid ${C.border}`, borderRadius: 2, padding: 20, marginBottom: 24 }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: C.text, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 16 }}>NEW KNOWLEDGE GAP</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <input placeholder="ギャップタイトル" value={gapForm.title} onChange={e => setGapForm(f => ({ ...f, title: e.target.value }))} style={fld} />
              <textarea placeholder="何がわかっていないか..." rows={3} value={gapForm.description} onChange={e => setGapForm(f => ({ ...f, description: e.target.value }))} style={{ ...fld, resize: "vertical" as const }} />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <select value={gapForm.gapType} onChange={e => setGapForm(f => ({ ...f, gapType: e.target.value as any }))} style={sel}>
                  <option value="evidence">Evidence</option>
                  <option value="analysis">Analysis</option>
                  <option value="interview">Interview</option>
                  <option value="data">Data</option>
                  <option value="other">Other</option>
                </select>
                <select value={gapForm.severity} onChange={e => setGapForm(f => ({ ...f, severity: e.target.value as any }))} style={sel}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={() => createGapMutation.mutate({ projectId, data: { title: gapForm.title, description: gapForm.description, gapType: gapForm.gapType, severity: gapForm.severity } })}
                  disabled={!gapForm.title}
                  style={{ padding: "7px 16px", borderRadius: 2, border: "none", background: C.primary, color: "#fff", cursor: "pointer", fontSize: 11, fontWeight: 500 }}
                >
                  作成
                </button>
                <button onClick={() => setShowGapForm(false)} style={{ padding: "7px 12px", borderRadius: 2, border: `1px solid ${C.border}`, background: "none", color: C.muted, cursor: "pointer", fontSize: 11 }}>
                  キャンセル
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Task create form */}
        {showTaskForm && tab === "tasks" && (
          <div style={{ maxWidth: 500, background: C.white, border: `1px solid ${C.border}`, borderRadius: 2, padding: 20, marginBottom: 24 }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: C.text, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 16 }}>NEW TASK</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <input placeholder="タスクタイトル" value={taskForm.title} onChange={e => setTaskForm(f => ({ ...f, title: e.target.value }))} style={fld} />
              <textarea placeholder="説明" rows={3} value={taskForm.description} onChange={e => setTaskForm(f => ({ ...f, description: e.target.value }))} style={{ ...fld, resize: "vertical" as const }} />
              <select value={taskForm.taskType} onChange={e => setTaskForm(f => ({ ...f, taskType: e.target.value as any }))} style={sel}>
                <option value="research">Research</option>
                <option value="analysis">Analysis</option>
                <option value="interview">Interview</option>
                <option value="revision">Revision</option>
                <option value="other">Other</option>
              </select>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={() => createTaskMutation.mutate({ projectId, data: { title: taskForm.title, description: taskForm.description, taskType: taskForm.taskType } })}
                  disabled={!taskForm.title}
                  style={{ padding: "7px 16px", borderRadius: 2, border: "none", background: C.primary, color: "#fff", cursor: "pointer", fontSize: 11, fontWeight: 500 }}
                >
                  作成
                </button>
                <button onClick={() => setShowTaskForm(false)} style={{ padding: "7px 12px", borderRadius: 2, border: `1px solid ${C.border}`, background: "none", color: C.muted, cursor: "pointer", fontSize: 11 }}>
                  キャンセル
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Gap detail */}
        {tab === "gaps" && selectedGap && (
          <div style={{ maxWidth: 640 }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 20 }}>
              <Target style={{ width: 18, height: 18, color: C.red, marginTop: 2, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <h2 style={{ fontSize: 20, fontWeight: 700, color: C.text, margin: "0 0 8px" }}>{selectedGap.title}</h2>
                <div style={{ display: "flex", gap: 8 }}>
                  <Badge label={selectedGap.status} color={STATUS_COLORS[selectedGap.status] ?? C.muted} />
                  <Badge label={selectedGap.severity ?? "medium"} color={SEV_COLORS[selectedGap.severity ?? "medium"]} />
                </div>
              </div>
              {selectedGap.status !== "resolved" && (
                <button
                  onClick={() => updateGapMutation.mutate({ projectId, gapId: selectedGap.id, data: { status: "resolved" } })}
                  style={{
                    display: "flex", alignItems: "center", gap: 5,
                    padding: "6px 12px", borderRadius: 2, border: `1px solid ${C.border}`,
                    background: C.white, color: C.text, cursor: "pointer", fontSize: 11,
                  }}
                >
                  <CheckCircle2 style={{ width: 11, height: 11 }} /> Resolve
                </button>
              )}
            </div>

            {selectedGap.description && (
              <p style={{ fontSize: 13, color: C.muted, lineHeight: 1.7, marginBottom: 24 }}>{selectedGap.description}</p>
            )}

            <div>
              <p style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 12 }}>RELATED TASKS ({relatedTasks.length})</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {relatedTasks.map(task => (
                  <div key={task.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", background: C.white, border: `1px solid ${C.border}`, borderRadius: 2 }}>
                    <button
                      onClick={() => updateTaskMutation.mutate({ projectId, taskId: task.id, data: { status: task.status === "done" ? "todo" : "done" } })}
                      style={{ background: "none", border: "none", cursor: "pointer", padding: 0, flexShrink: 0 }}
                    >
                      {task.status === "done"
                        ? <CheckCircle2 style={{ width: 15, height: 15, color: C.green }} />
                        : <Circle style={{ width: 15, height: 15, color: C.muted }} />}
                    </button>
                    <span style={{ fontSize: 12, color: task.status === "done" ? C.muted : C.text, textDecoration: task.status === "done" ? "line-through" : "none" }}>{task.title}</span>
                    <Badge label={task.status} color={STATUS_COLORS[task.status] ?? C.muted} />
                  </div>
                ))}
              </div>
              <button
                onClick={() => { setTab("tasks"); setShowTaskForm(true); }}
                style={{
                  display: "flex", alignItems: "center", gap: 5, marginTop: 10,
                  padding: "6px 12px", borderRadius: 2, border: `1px solid ${C.border}`,
                  background: "none", color: C.muted, cursor: "pointer", fontSize: 11,
                }}
              >
                <Plus style={{ width: 10, height: 10 }} /> Add Task
              </button>
            </div>
          </div>
        )}

        {/* Tasks kanban */}
        {tab === "tasks" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, maxWidth: 860 }}>
            {(["todo", "doing", "done"] as const).map(status => {
              const statusTasks = tasks.filter(t => t.status === status);
              return (
                <div key={status} style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 2 }}>
                  <div style={{ padding: "10px 14px", borderBottom: `1px solid ${C.border}` }}>
                    <span style={{ fontSize: 9, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.08em" }}>{status.replace("_", " ")} ({statusTasks.length})</span>
                  </div>
                  <div style={{ padding: 10, display: "flex", flexDirection: "column", gap: 6 }}>
                    {statusTasks.map(task => (
                      <div key={task.id} style={{ padding: "8px 10px", background: C.bg, borderRadius: 2, border: `1px solid ${C.border}` }}>
                        <p style={{ fontSize: 12, fontWeight: 600, color: C.text, margin: "0 0 6px" }}>{task.title}</p>
                        {status !== "done" && (
                          <button
                            onClick={() => updateTaskMutation.mutate({ projectId, taskId: task.id, data: { status: status === "todo" ? "doing" : "done" } })}
                            style={{ padding: "3px 8px", borderRadius: 2, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", fontSize: 10, color: C.muted }}
                          >
                            → {status === "todo" ? "Doing" : "Done"}
                          </button>
                        )}
                      </div>
                    ))}
                    {statusTasks.length === 0 && <p style={{ fontSize: 11, color: C.muted, textAlign: "center", padding: "12px 0" }}>なし</p>}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Empty state for gaps */}
        {tab === "gaps" && !selectedGap && !showGapForm && openGaps.length > 0 && (
          <div style={{ height: "60%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: C.muted }}>
            <ChevronRight style={{ width: 28, height: 28, marginBottom: 8, opacity: 0.4 }} />
            <p style={{ fontSize: 13 }}>ギャップを選択してください</p>
          </div>
        )}

        {tab === "gaps" && openGaps.length === 0 && closedGaps.length === 0 && !showGapForm && (
          <div style={{ height: "60%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: C.muted }}>
            <Target style={{ width: 36, height: 36, marginBottom: 12, opacity: 0.3 }} />
            <p style={{ fontSize: 13, marginBottom: 6 }}>知識ギャップを追加</p>
            <button
              onClick={() => setShowGapForm(true)}
              style={{ padding: "7px 16px", borderRadius: 2, border: `1px solid ${C.border}`, background: C.white, cursor: "pointer", fontSize: 12, color: C.text }}
            >
              + New Gap
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
