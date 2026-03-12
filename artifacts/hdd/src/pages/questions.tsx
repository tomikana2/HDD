import { useState } from "react";
import { useAppState } from "@/hooks/use-app-state";
import { useListResearchQuestions, useCreateResearchQuestion, useUpdateResearchQuestion, useDeleteResearchQuestion } from "@workspace/api-client-react";
import { StatusBadge, PriorityBadge } from "@/components/ui/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, HelpCircle, Save, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";

export default function Questions() {
  const { projectId } = useAppState();
  const queryClient = useQueryClient();
  const [selectedRqId, setSelectedRqId] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  const { data: rqs = [], isLoading } = useListResearchQuestions(projectId!, {
    query: { enabled: !!projectId }
  });

  const createMutation = useCreateResearchQuestion({
    mutation: {
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/research-questions`] });
        setSelectedRqId(data.id);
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
      }
    }
  });

  if (!projectId) return null;

  const filteredRqs = rqs.filter(rq => rq.title.toLowerCase().includes(search.toLowerCase()));
  const selectedRq = rqs.find(rq => rq.id === selectedRqId);

  // Form State for editing
  const [editForm, setEditForm] = useState<any>({});
  
  const handleSelect = (rq: any) => {
    setSelectedRqId(rq.id);
    setEditForm({ ...rq });
  };

  const handleCreateNew = () => {
    createMutation.mutate({
      projectId,
      data: { title: "New Research Question", priority: "medium", status: "open" }
    });
  };

  const handleSave = () => {
    if (selectedRq) {
      updateMutation.mutate({
        projectId,
        rqId: selectedRq.id,
        data: {
          title: editForm.title,
          description: editForm.description,
          priority: editForm.priority,
          status: editForm.status,
          answerSummary: editForm.answerSummary
        }
      });
    }
  };

  return (
    <div className="h-full flex flex-col md:flex-row">
      {/* Left Panel: List */}
      <div className="w-full md:w-1/3 lg:w-2/5 border-r border-border bg-background flex flex-col h-full">
        <div className="p-4 border-b border-border space-y-4 bg-card/50">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold flex items-center gap-2"><HelpCircle className="w-5 h-5 text-primary" /> Questions</h2>
            <Button size="sm" onClick={handleCreateNew} disabled={createMutation.isPending}>
              <Plus className="w-4 h-4 mr-1" /> Add
            </Button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search questions..." 
              className="pl-9 bg-background border-border"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : filteredRqs.map((rq) => (
            <Card 
              key={rq.id} 
              className={`cursor-pointer border transition-all duration-200 hover:shadow-md ${selectedRqId === rq.id ? 'border-primary shadow-sm shadow-primary/10 bg-primary/5' : 'border-border bg-card'}`}
              onClick={() => handleSelect(rq)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <span className="text-xs font-mono text-muted-foreground">{rq.code || `RQ-${rq.id}`}</span>
                  <StatusBadge status={rq.status} />
                </div>
                <h3 className="font-semibold text-foreground text-sm leading-snug">{rq.title}</h3>
                <div className="mt-3 flex gap-2">
                  <PriorityBadge priority={rq.priority} />
                </div>
              </CardContent>
            </Card>
          ))}
          {filteredRqs.length === 0 && !isLoading && (
             <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-lg">
                No questions found.
             </div>
          )}
        </div>
      </div>

      {/* Right Panel: Editor */}
      <div className="flex-1 bg-card/30 flex flex-col h-full overflow-hidden">
        {selectedRq ? (
          <motion.div key={selectedRq.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex-1 overflow-y-auto p-6 lg:p-10">
            <div className="max-w-3xl mx-auto space-y-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="px-2 py-1 bg-muted rounded text-xs font-mono text-muted-foreground">{selectedRq.code || `RQ-${selectedRq.id}`}</span>
                  <StatusBadge status={editForm.status || selectedRq.status} />
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="text-red-400 hover:text-red-300 hover:bg-red-400/10 border-red-400/20"
                    onClick={() => {
                      if(confirm("Delete this question?")) deleteMutation.mutate({ projectId, rqId: selectedRq.id });
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                  <Button size="sm" onClick={handleSave} disabled={updateMutation.isPending} className="bg-primary text-primary-foreground shadow-lg shadow-primary/20">
                    <Save className="w-4 h-4 mr-2" /> Save Changes
                  </Button>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 block">Question Title</label>
                  <Input 
                    value={editForm.title || ""} 
                    onChange={e => setEditForm({...editForm, title: e.target.value})}
                    className="text-lg font-semibold py-6 bg-background"
                  />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 block">Status</label>
                    <Select value={editForm.status} onValueChange={v => setEditForm({...editForm, status: v})}>
                      <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="open">Open</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="answered">Answered</SelectItem>
                        <SelectItem value="blocked">Blocked</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 block">Priority</label>
                    <Select value={editForm.priority} onValueChange={v => setEditForm({...editForm, priority: v})}>
                      <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="low">Low</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 block">Description & Context</label>
                  <Textarea 
                    value={editForm.description || ""} 
                    onChange={e => setEditForm({...editForm, description: e.target.value})}
                    className="min-h-[120px] bg-background resize-none"
                    placeholder="Provide context on why this question is important..."
                  />
                </div>

                {editForm.status === 'answered' && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                    <label className="text-xs font-bold text-emerald-500 uppercase tracking-wider mb-2 block flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" /> Answer Summary
                    </label>
                    <Textarea 
                      value={editForm.answerSummary || ""} 
                      onChange={e => setEditForm({...editForm, answerSummary: e.target.value})}
                      className="min-h-[160px] bg-emerald-500/5 border-emerald-500/30 text-emerald-50 focus-visible:ring-emerald-500/30"
                      placeholder="Summarize the final answer to this research question..."
                    />
                  </motion.div>
                )}
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground flex-col gap-4">
            <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center border border-border">
              <HelpCircle className="w-8 h-8 opacity-50" />
            </div>
            <p>Select a question to view details</p>
          </div>
        )}
      </div>
    </div>
  );
}
