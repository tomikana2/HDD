import { useState } from "react";
import { useAppState } from "@/hooks/use-app-state";
import { useListInterviews, useCreateInterview, useGetInterview, useUpdateInterview, useUpsertInterviewGuide } from "@workspace/api-client-react";
import { Users, Plus, Calendar, Clock, Save, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useQueryClient } from "@tanstack/react-query";
import { StatusBadge } from "@/components/ui/status-badge";
import { format } from "date-fns";
import ReactMarkdown from "react-markdown";

export default function Interviews() {
  const { projectId } = useAppState();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const { data: items = [] } = useListInterviews(projectId!, { query: { enabled: !!projectId } });

  const createMutation = useCreateInterview({
    mutation: { onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/interviews`] });
      setSelectedId(data.id);
    }}
  });

  const { data: detailData } = useGetInterview(projectId!, selectedId!, {
    query: { enabled: !!(projectId && selectedId) }
  });

  const updateMutation = useUpdateInterview({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/interviews/${selectedId}`] }) }
  });

  const upsertGuideMutation = useUpsertInterviewGuide({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/interviews/${selectedId}`] }) }
  });

  const [guideMd, setGuideMd] = useState("");
  const [isEditingGuide, setIsEditingGuide] = useState(false);

  // Sync guide state when detail loads
  useState(() => {
    if (detailData?.guide) setGuideMd(detailData.guide.contentMd);
  });

  if (!projectId) return null;

  return (
    <div className="h-full flex flex-col bg-background">
      <div className="h-14 px-6 border-b border-border bg-card flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-3">
          <Users className="w-5 h-5 text-pink-400" />
          <h1 className="font-bold text-foreground tracking-tight">Interview Workspace</h1>
        </div>
        <Button size="sm" onClick={() => createMutation.mutate({ projectId, data: { title: "New Interview" } })}>
          <Plus className="w-4 h-4 mr-1" /> Schedule Interview
        </Button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left List */}
        <div className="w-1/3 xl:w-1/4 border-r border-border bg-card/30 overflow-y-auto p-4 space-y-3">
          {items.map(item => (
            <Card 
              key={item.id} 
              className={`cursor-pointer transition-all ${selectedId === item.id ? 'border-pink-500 bg-pink-500/5 ring-1 ring-pink-500' : 'border-border hover:border-pink-500/50'}`}
              onClick={() => setSelectedId(item.id)}
            >
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-mono font-bold text-muted-foreground">INT-{item.id}</span>
                  <StatusBadge status={item.status} />
                </div>
                <h3 className="font-semibold text-sm">{item.title}</h3>
                <div className="mt-2 text-xs text-muted-foreground flex items-center gap-1">
                   <Calendar className="w-3 h-3" /> {item.scheduledAt ? format(new Date(item.scheduledAt), 'MMM d, yyyy') : 'Unscheduled'}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Right Detail */}
        <div className="flex-1 overflow-y-auto bg-background p-6 lg:p-8">
          {selectedId && detailData ? (
            <div className="max-w-4xl mx-auto space-y-8">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-2xl font-bold text-foreground mb-2">{detailData.title}</h2>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1 bg-muted px-2 py-1 rounded"><Users className="w-4 h-4"/> {detailData.intervieweeName || "Unassigned"} ({detailData.intervieweeRole || "Role"})</span>
                    <span className="flex items-center gap-1"><Clock className="w-4 h-4"/> {detailData.status}</span>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={() => updateMutation.mutate({ projectId, interviewId: selectedId, data: { status: 'completed' }})}>Mark Completed</Button>
              </div>

              <div className="bg-card border border-border p-6 rounded-xl space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Objective</h3>
                <Textarea 
                  defaultValue={detailData.objective || ""}
                  className="bg-background min-h-[80px]"
                  placeholder="What hypotheses are we testing in this interview?"
                  onBlur={(e) => updateMutation.mutate({ projectId, interviewId: selectedId, data: { objective: e.target.value }})}
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2"><FileText className="w-4 h-4"/> Interview Guide</h3>
                  <Button size="sm" variant={isEditingGuide ? "default" : "outline"} onClick={() => {
                    if (isEditingGuide) {
                      upsertGuideMutation.mutate({ projectId, interviewId: selectedId, data: { contentMd: guideMd } });
                    }
                    setIsEditingGuide(!isEditingGuide);
                  }}>
                    {isEditingGuide ? <><Save className="w-4 h-4 mr-2" /> Save Guide</> : "Edit Guide"}
                  </Button>
                </div>
                
                {isEditingGuide ? (
                  <Textarea 
                    value={guideMd}
                    onChange={(e) => setGuideMd(e.target.value)}
                    className="min-h-[400px] font-mono text-sm bg-card border-border"
                  />
                ) : (
                  <div className="min-h-[400px] bg-card border border-border rounded-xl p-6 prose prose-invert max-w-none">
                    <ReactMarkdown>{detailData.guide?.contentMd || "*No guide written yet. Click edit to start.*"}</ReactMarkdown>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-muted-foreground">Select an interview to view details</div>
          )}
        </div>
      </div>
    </div>
  );
}
