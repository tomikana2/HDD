import { useState } from "react";
import { useAppState } from "@/hooks/use-app-state";
import { useListHypotheses, useCreateHypothesis, useUpdateHypothesis, useDeleteHypothesis } from "@workspace/api-client-react";
import { StatusBadge, PriorityBadge } from "@/components/ui/status-badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Lightbulb, Plus, ShieldAlert, Check, FileText, Trash2, SlidersHorizontal } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Slider } from "@/components/ui/slider";

export default function Hypotheses() {
  const { projectId } = useAppState();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const { data: items = [], isLoading } = useListHypotheses(projectId!, {
    query: { enabled: !!projectId }
  });

  const createMutation = useCreateHypothesis({
    mutation: {
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/hypotheses`] });
        setSelectedId(data.id);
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
      }
    }
  });

  if (!projectId) return null;

  const selectedItem = items.find(i => i.id === selectedId);
  const [editForm, setEditForm] = useState<any>({});

  const handleSelect = (item: any) => {
    setSelectedId(item.id);
    setEditForm({ ...item, confidenceScore: item.confidenceScore || 50 });
  };

  const handleSave = () => {
    if (selectedItem) {
      updateMutation.mutate({
        projectId,
        hypothesisId: selectedItem.id,
        data: {
          statement: editForm.statement,
          rationale: editForm.rationale,
          status: editForm.status,
          priority: editForm.priority,
          confidenceScore: editForm.confidenceScore
        }
      });
    }
  };

  const getConfidenceColor = (score: number) => {
    if (score >= 80) return "bg-emerald-500";
    if (score >= 50) return "bg-amber-500";
    return "bg-red-500";
  };

  return (
    <div className="h-full flex flex-col bg-background">
      <div className="p-6 border-b border-border bg-card/50 flex justify-between items-center z-10 relative">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 text-foreground">
            <Lightbulb className="w-6 h-6 text-amber-400" />
            Hypotheses Board
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Define and track the validation status of core project assumptions.</p>
        </div>
        <Button 
          onClick={() => createMutation.mutate({ projectId, data: { statement: "New Hypothesis", status: "draft", priority: "medium" }})}
          className="shadow-md shadow-primary/20"
        >
          <Plus className="w-4 h-4 mr-2" /> New Hypothesis
        </Button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left: Grid of Hypotheses */}
        <div className={`flex-1 overflow-y-auto p-6 transition-all duration-300 ${selectedItem ? 'w-1/2 pr-3' : 'w-full'}`}>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {isLoading ? (
              <div className="col-span-full text-center py-10 text-muted-foreground">Loading...</div>
            ) : items.map((item) => (
              <motion.div key={item.id} layoutId={`hyp-${item.id}`}>
                <Card 
                  className={`cursor-pointer border hover:border-primary/50 transition-all ${selectedId === item.id ? 'ring-2 ring-primary border-primary bg-primary/5' : 'bg-card'}`}
                  onClick={() => handleSelect(item)}
                >
                  <CardContent className="p-5">
                    <div className="flex justify-between items-start mb-3">
                      <span className="text-xs font-mono font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded">{item.code || `H-${item.id}`}</span>
                      <StatusBadge status={item.status} />
                    </div>
                    <h3 className="font-semibold text-base leading-snug mb-4">{item.statement}</h3>
                    
                    <div className="space-y-1.5 mt-auto">
                      <div className="flex justify-between text-xs text-muted-foreground font-medium">
                        <span>Confidence</span>
                        <span>{item.confidenceScore || 0}%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                        <div 
                          className={`h-full ${getConfidenceColor(item.confidenceScore || 0)}`} 
                          style={{ width: `${item.confidenceScore || 0}%` }}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Right: Detail Panel */}
        <AnimatePresence>
          {selectedItem && (
            <motion.div 
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: "50%", opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="border-l border-border bg-card/30 overflow-y-auto"
            >
              <div className="p-6 max-w-2xl mx-auto space-y-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold">Edit Hypothesis</h2>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="icon" className="text-red-400 hover:text-red-300 hover:bg-red-400/10"
                      onClick={() => { if(confirm("Delete?")) deleteMutation.mutate({ projectId, hypothesisId: selectedItem.id }); }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                    <Button size="sm" onClick={handleSave} disabled={updateMutation.isPending}>Save</Button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-muted-foreground uppercase mb-2 block">Statement</label>
                    <Textarea 
                      value={editForm.statement || ""} 
                      onChange={e => setEditForm({...editForm, statement: e.target.value})}
                      className="text-base font-medium resize-none bg-background"
                      rows={3}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-muted-foreground uppercase mb-2 block">Status</label>
                      <Select value={editForm.status} onValueChange={v => setEditForm({...editForm, status: v})}>
                        <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="plausible">Plausible</SelectItem>
                          <SelectItem value="validated">Validated</SelectItem>
                          <SelectItem value="weakened">Weakened</SelectItem>
                          <SelectItem value="rejected">Rejected</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-muted-foreground uppercase mb-2 block">Priority</label>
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

                  <div className="pt-2 pb-4 p-4 border border-border rounded-lg bg-background">
                    <label className="text-xs font-bold text-muted-foreground uppercase mb-4 flex items-center justify-between">
                      <span>Confidence Score</span>
                      <span className="text-foreground font-mono">{editForm.confidenceScore}%</span>
                    </label>
                    <Slider 
                      value={[editForm.confidenceScore]} 
                      onValueChange={([v]) => setEditForm({...editForm, confidenceScore: v})}
                      max={100} step={5}
                      className="py-2"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-muted-foreground uppercase mb-2 block">Rationale / Reasoning</label>
                    <Textarea 
                      value={editForm.rationale || ""} 
                      onChange={e => setEditForm({...editForm, rationale: e.target.value})}
                      className="min-h-[150px] bg-background resize-y"
                      placeholder="Why do we believe this?"
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
