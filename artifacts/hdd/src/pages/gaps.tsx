import { useState } from "react";
import { useAppState } from "@/hooks/use-app-state";
import { useListGaps, useCreateGap, useUpdateGap, useListTasks, useCreateTask, useUpdateTask } from "@workspace/api-client-react";
import { Target, Plus, CheckCircle2, Circle, ChevronRight, ListTodo } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge, PriorityBadge } from "@/components/ui/status-badge";
import { useQueryClient } from "@tanstack/react-query";

export default function Gaps() {
  const { projectId } = useAppState();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"gaps" | "tasks">("gaps");
  const [showGapForm, setShowGapForm] = useState(false);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [selectedGapId, setSelectedGapId] = useState<number | null>(null);
  const [gapForm, setGapForm] = useState({ title: "", description: "", gapType: "evidence" as const, severity: "medium" as const });
  const [taskForm, setTaskForm] = useState({ title: "", description: "", taskType: "research" as const, gapId: "" });

  const { data: gaps = [] } = useListGaps(projectId!, { query: { enabled: !!projectId } });
  const { data: tasks = [] } = useListTasks(projectId!, { query: { enabled: !!projectId } });

  const createGapMutation = useCreateGap({
    mutation: { onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/gaps`] }); setShowGapForm(false); setGapForm({ title: "", description: "", priority: "medium" }); }}
  });

  const updateGapMutation = useUpdateGap({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/gaps`] }) }
  });

  const createTaskMutation = useCreateTask({
    mutation: { onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/tasks`] }); setShowTaskForm(false); setTaskForm({ title: "", description: "", assignee: "", gapId: "" }); }}
  });

  const updateTaskMutation = useUpdateTask({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/tasks`] }) }
  });

  if (!projectId) return null;

  const openGaps = gaps.filter(g => g.status !== "resolved" && g.status !== "closed");
  const closedGaps = gaps.filter(g => g.status === "resolved" || g.status === "closed");
  const openTasks = tasks.filter(t => t.status !== "done" && t.status !== "cancelled");
  const doneTasks = tasks.filter(t => t.status === "done" || t.status === "cancelled");

  return (
    <div className="flex h-full">
      <div className="w-72 border-r border-border/50 bg-background/50 flex flex-col">
        <div className="p-4 border-b border-border/50">
          <div className="flex gap-1 bg-muted rounded-lg p-1">
            <button onClick={() => setTab("gaps")} className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${tab === "gaps" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              Gaps ({openGaps.length})
            </button>
            <button onClick={() => setTab("tasks")} className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${tab === "tasks" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              Tasks ({openTasks.length})
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {tab === "gaps" && (
            <>
              {openGaps.map(gap => (
                <button key={gap.id} onClick={() => setSelectedGapId(gap.id)} className={`w-full text-left p-3 rounded-lg border transition-all ${selectedGapId === gap.id ? "border-primary/50 bg-primary/5" : "border-transparent hover:border-border hover:bg-muted/50"}`}>
                  <div className="flex items-center justify-between mb-1">
                    <Target className="w-4 h-4 text-red-400" />
                    <PriorityBadge priority={gap.severity || "medium"} />
                  </div>
                  <p className="text-sm font-medium text-foreground line-clamp-2">{gap.title}</p>
                  <StatusBadge status={gap.status} className="mt-1.5" />
                </button>
              ))}
              {closedGaps.length > 0 && (
                <div className="pt-3">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-2 mb-2">Resolved ({closedGaps.length})</p>
                  {closedGaps.map(gap => (
                    <button key={gap.id} onClick={() => setSelectedGapId(gap.id)} className="w-full text-left p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all">
                      <p className="text-sm line-clamp-1">{gap.title}</p>
                    </button>
                  ))}
                </div>
              )}
              {openGaps.length === 0 && closedGaps.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Target className="w-8 h-8 text-muted-foreground mb-2 opacity-50" />
                  <p className="text-sm text-muted-foreground">No gaps yet</p>
                </div>
              )}
            </>
          )}

          {tab === "tasks" && (
            <>
              {openTasks.map(task => (
                <div key={task.id} className="p-3 rounded-lg border border-transparent hover:border-border hover:bg-muted/50 transition-all">
                  <div className="flex items-start gap-2">
                    <button onClick={() => updateTaskMutation.mutate({ projectId, taskId: task.id, data: { status: "done" } })}>
                      <Circle className="w-4 h-4 text-muted-foreground mt-0.5 hover:text-emerald-400 transition-colors" />
                    </button>
                    <div>
                      <p className="text-sm font-medium text-foreground">{task.title}</p>
                      {task.assignee && <p className="text-xs text-muted-foreground mt-0.5">→ {task.assignee}</p>}
                      <StatusBadge status={task.status} className="mt-1.5" />
                    </div>
                  </div>
                </div>
              ))}
              {doneTasks.length > 0 && (
                <div className="pt-3">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-2 mb-2">Done ({doneTasks.length})</p>
                  {doneTasks.map(task => (
                    <div key={task.id} className="p-2 rounded-lg text-muted-foreground flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <p className="text-sm line-clamp-1">{task.title}</p>
                    </div>
                  ))}
                </div>
              )}
              {openTasks.length === 0 && doneTasks.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <ListTodo className="w-8 h-8 text-muted-foreground mb-2 opacity-50" />
                  <p className="text-sm text-muted-foreground">No tasks yet</p>
                </div>
              )}
            </>
          )}
        </div>

        <div className="p-3 border-t border-border/50">
          {tab === "gaps" ? (
            <Button className="w-full" size="sm" onClick={() => setShowGapForm(true)}>
              <Plus className="w-4 h-4 mr-1" /> New Gap
            </Button>
          ) : (
            <Button className="w-full" size="sm" onClick={() => setShowTaskForm(true)}>
              <Plus className="w-4 h-4 mr-1" /> New Task
            </Button>
          )}
        </div>
      </div>

      <div className="flex-1 p-8 overflow-y-auto">
        {showGapForm && (
          <Card className="max-w-lg mb-6 border-border/50">
            <CardHeader><CardTitle className="text-base">New Knowledge Gap</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <Input placeholder="Gap title" value={gapForm.title} onChange={e => setGapForm(f => ({ ...f, title: e.target.value }))} />
              <Textarea placeholder="Description (what do we not know?)" value={gapForm.description} onChange={e => setGapForm(f => ({ ...f, description: e.target.value }))} rows={3} />
              <Select value={gapForm.gapType} onValueChange={v => setGapForm(f => ({ ...f, gapType: v as any }))}>
                <SelectTrigger><SelectValue placeholder="Gap type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="evidence">Evidence</SelectItem>
                  <SelectItem value="analysis">Analysis</SelectItem>
                  <SelectItem value="interview">Interview</SelectItem>
                  <SelectItem value="data">Data</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
              <Select value={gapForm.severity} onValueChange={v => setGapForm(f => ({ ...f, severity: v as any }))}>
                <SelectTrigger><SelectValue placeholder="Severity" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                <Button onClick={() => createGapMutation.mutate({ projectId, data: { title: gapForm.title, description: gapForm.description, gapType: gapForm.gapType, severity: gapForm.severity } })} disabled={!gapForm.title}>Create</Button>
                <Button variant="outline" onClick={() => setShowGapForm(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {showTaskForm && (
          <Card className="max-w-lg mb-6 border-border/50">
            <CardHeader><CardTitle className="text-base">New Task</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <Input placeholder="Task title" value={taskForm.title} onChange={e => setTaskForm(f => ({ ...f, title: e.target.value }))} />
              <Textarea placeholder="Description" value={taskForm.description} onChange={e => setTaskForm(f => ({ ...f, description: e.target.value }))} rows={3} />
              <Select value={taskForm.taskType} onValueChange={v => setTaskForm(f => ({ ...f, taskType: v as any }))}>
                <SelectTrigger><SelectValue placeholder="Task type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="research">Research</SelectItem>
                  <SelectItem value="analysis">Analysis</SelectItem>
                  <SelectItem value="interview">Interview</SelectItem>
                  <SelectItem value="revision">Revision</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                <Button onClick={() => createTaskMutation.mutate({ projectId, data: { title: taskForm.title, description: taskForm.description, taskType: taskForm.taskType } })} disabled={!taskForm.title}>Create</Button>
                <Button variant="outline" onClick={() => setShowTaskForm(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {tab === "gaps" && selectedGapId && (() => {
          const gap = gaps.find(g => g.id === selectedGapId);
          if (!gap) return null;
          const relatedTasks = tasks.filter(t => t.gapId === gap.id);
          return (
            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <Target className="w-5 h-5 text-red-400" />
                  <h2 className="text-xl font-bold text-foreground">{gap.title}</h2>
                  <StatusBadge status={gap.status} />
                  <PriorityBadge priority={gap.severity || "medium"} />
                </div>
                {gap.description && <p className="text-muted-foreground mt-2">{gap.description}</p>}
                <div className="flex gap-2 mt-4">
                  {gap.status !== "resolved" && (
                    <Button size="sm" variant="outline" onClick={() => updateGapMutation.mutate({ projectId, gapId: gap.id, data: { status: "resolved" } })}>
                      <CheckCircle2 className="w-4 h-4 mr-1" /> Mark Resolved
                    </Button>
                  )}
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Related Tasks ({relatedTasks.length})</h3>
                {relatedTasks.map(task => (
                  <div key={task.id} className="flex items-center gap-3 p-3 rounded-lg border border-border/50 mb-2">
                    <button onClick={() => updateTaskMutation.mutate({ projectId, taskId: task.id, data: { status: task.status === "done" ? "todo" : "done" } })}>
                      {task.status === "done" ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <Circle className="w-5 h-5 text-muted-foreground hover:text-emerald-400 transition-colors" />}
                    </button>
                    <span className={`text-sm ${task.status === "done" ? "line-through text-muted-foreground" : "text-foreground"}`}>{task.title}</span>
                    {task.assignee && <span className="text-xs text-muted-foreground ml-auto">{task.assignee}</span>}
                  </div>
                ))}
                <Button size="sm" variant="outline" className="mt-2" onClick={() => { setTab("tasks"); setShowTaskForm(true); setTaskForm(f => ({ ...f, gapId: String(gap.id) })); }}>
                  <Plus className="w-4 h-4 mr-1" /> Add Task
                </Button>
              </div>
            </div>
          );
        })()}

        {tab === "gaps" && !selectedGapId && openGaps.length > 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <ChevronRight className="w-8 h-8 text-muted-foreground mb-2 opacity-50" />
            <p className="text-muted-foreground">Select a gap to view details</p>
          </div>
        )}

        {tab === "tasks" && (
          <div className="grid grid-cols-3 gap-6 max-w-5xl">
            {(["todo", "doing", "done"] as const).map(status => {
              const statusTasks = tasks.filter(t => t.status === status);
              return (
                <Card key={status} className="border-border/50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                      {status.replace("_", " ")} ({statusTasks.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {statusTasks.map(task => (
                      <div key={task.id} className="p-3 rounded-lg bg-muted/30 border border-border/30 hover:border-border/60 transition-all">
                        <p className="text-sm font-medium text-foreground">{task.title}</p>
                        {task.assignee && <p className="text-xs text-muted-foreground mt-1">{task.assignee}</p>}
                        <div className="flex gap-1 mt-2">
                          {status !== "done" && (
                            <Button size="sm" variant="ghost" className="h-6 text-xs px-2" onClick={() => updateTaskMutation.mutate({ projectId, taskId: task.id, data: { status: status === "todo" ? "doing" : "done" } })}>
                              {status === "todo" ? "→ Doing" : "→ Done"}
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                    {statusTasks.length === 0 && <p className="text-xs text-muted-foreground py-4 text-center">No tasks</p>}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
