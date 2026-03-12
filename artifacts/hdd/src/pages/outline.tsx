import { useState } from "react";
import { useAppState } from "@/hooks/use-app-state";
import { useListOutlines, useCreateOutline, useGetOutline, useCreateOutlineBlock, useUpdateOutlineBlock, useDeleteOutlineBlock } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { AlignLeft, Plus, ChevronRight, FileText, AlertTriangle, Save, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { StatusBadge } from "@/components/ui/status-badge";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function Outline() {
  const { projectId } = useAppState();
  const queryClient = useQueryClient();
  const [selectedBlockId, setSelectedBlockId] = useState<number | null>(null);

  // For MVP, just grab the first outline for the project, or create one if none exists.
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
    mutation: { onSuccess: () => {
      setSelectedBlockId(null);
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/outlines/${activeOutline?.id}`] });
    }}
  });

  const [editForm, setEditForm] = useState<any>({});

  if (!projectId) return null;

  if (outlines.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 bg-background text-center space-y-4">
        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center">
          <AlignLeft className="w-8 h-8 text-muted-foreground" />
        </div>
        <h2 className="text-2xl font-bold text-foreground">Story Outline</h2>
        <p className="text-muted-foreground max-w-md">The outline is the backbone of your deliverable. Create one to start structuring your narrative.</p>
        <Button onClick={() => createOutlineMutation.mutate({ projectId, data: { title: "Main Story Outline", description: "" } })}>
          Create Outline
        </Button>
      </div>
    );
  }

  const blocks = outlineData?.blocks || [];
  // Simple flat sort for MVP instead of true recursive tree rendering
  const sortedBlocks = [...blocks].sort((a, b) => a.sortOrder - b.sortOrder);
  const selectedBlock = blocks.find(b => b.id === selectedBlockId);

  const handleSelect = (block: any) => {
    setSelectedBlockId(block.id);
    setEditForm({ ...block });
  };

  const handleSave = () => {
    if (selectedBlock) {
      updateBlockMutation.mutate({
        projectId,
        outlineId: activeOutline.id,
        blockId: selectedBlock.id,
        data: {
          heading: editForm.heading,
          keyMessage: editForm.keyMessage,
          bodyMd: editForm.bodyMd,
          blockType: editForm.blockType,
          evidenceStrength: editForm.evidenceStrength
        }
      });
    }
  };

  const handleAddBlock = () => {
    createBlockMutation.mutate({
      projectId,
      outlineId: activeOutline.id,
      data: {
        blockType: "section",
        sortOrder: blocks.length * 10,
        heading: "New Section"
      }
    });
  };

  const strengthColors: Record<string, string> = {
    strong: "bg-emerald-500",
    moderate: "bg-amber-500",
    weak: "bg-orange-500",
    missing: "bg-red-500",
  };

  return (
    <div className="h-full flex flex-col bg-background">
      <div className="h-14 px-6 border-b border-border bg-card flex justify-between items-center">
        <div className="flex items-center gap-3">
          <AlignLeft className="w-5 h-5 text-indigo-400" />
          <h1 className="font-bold text-foreground tracking-tight">{activeOutline.title}</h1>
        </div>
        <Button size="sm" onClick={handleAddBlock} className="h-8">
          <Plus className="w-4 h-4 mr-1" /> Add Block
        </Button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left: Tree View */}
        <div className="w-1/3 border-r border-border bg-card/30 overflow-y-auto p-4 space-y-2">
          {sortedBlocks.map((block) => (
            <div 
              key={block.id}
              onClick={() => handleSelect(block)}
              className={`p-3 rounded-lg border cursor-pointer transition-all ${selectedBlockId === block.id ? 'bg-primary/10 border-primary shadow-sm' : 'bg-background border-border hover:border-primary/30'}`}
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground bg-muted px-1.5 rounded-sm">{block.blockType}</span>
                  {block.syncState === 'drifted' && <AlertTriangle className="w-3.5 h-3.5 text-red-500" />}
                </div>
                <div className={`w-2 h-2 rounded-full ${strengthColors[block.evidenceStrength]}`} title={`Evidence: ${block.evidenceStrength}`} />
              </div>
              <p className={`font-medium text-sm truncate ${selectedBlockId === block.id ? 'text-primary' : 'text-foreground'}`}>
                {block.heading || "Untitled"}
              </p>
              {block.keyMessage && (
                <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{block.keyMessage}</p>
              )}
            </div>
          ))}
          {sortedBlocks.length === 0 && !isLoading && (
            <div className="text-center py-8 text-muted-foreground text-sm border border-dashed rounded-lg">No blocks yet.</div>
          )}
        </div>

        {/* Right: Editor */}
        <div className="flex-1 bg-background overflow-y-auto">
          {selectedBlock ? (
            <div className="max-w-4xl mx-auto p-8 space-y-8">
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <div className="flex items-center gap-3">
                  <Select value={editForm.blockType} onValueChange={v => setEditForm({...editForm, blockType: v})}>
                    <SelectTrigger className="w-[120px] h-8 text-xs bg-muted border-none"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="chapter">Chapter</SelectItem>
                      <SelectItem value="section">Section</SelectItem>
                      <SelectItem value="point">Point</SelectItem>
                    </SelectContent>
                  </Select>
                  {selectedBlock.syncState === 'drifted' && (
                    <StatusBadge status="drifted" className="bg-red-500/10 text-red-500 border-red-500/20" />
                  )}
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" size="icon" className="text-red-400 hover:text-red-300 hover:bg-red-400/10"
                    onClick={() => { if(confirm("Delete block?")) deleteBlockMutation.mutate({ projectId, outlineId: activeOutline.id, blockId: selectedBlock.id }); }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                  <Button size="sm" onClick={handleSave} disabled={updateBlockMutation.isPending} className="bg-primary text-primary-foreground">
                    <Save className="w-4 h-4 mr-2" /> Save
                  </Button>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2 block">Heading</label>
                  <Input 
                    value={editForm.heading || ""} 
                    onChange={e => setEditForm({...editForm, heading: e.target.value})}
                    className="text-xl font-bold bg-transparent border-x-0 border-t-0 border-b-border rounded-none px-0 focus-visible:ring-0 focus-visible:border-primary"
                    placeholder="Enter heading..."
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2 flex justify-between">
                    Key Message / Claim
                    <span className="text-[10px] text-primary bg-primary/10 px-2 rounded-full normal-case">Directly translates to slide takeaway</span>
                  </label>
                  <Textarea 
                    value={editForm.keyMessage || ""} 
                    onChange={e => setEditForm({...editForm, keyMessage: e.target.value})}
                    className="text-base font-medium resize-none bg-card border-border/50 min-h-[80px]"
                    placeholder="What is the single most important takeaway from this block?"
                  />
                </div>

                <div className="grid grid-cols-2 gap-6 p-4 rounded-lg border border-border/50 bg-card/30">
                  <div>
                     <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2 block">Evidence Strength</label>
                     <Select value={editForm.evidenceStrength} onValueChange={v => setEditForm({...editForm, evidenceStrength: v})}>
                        <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="strong">Strong (Primary data)</SelectItem>
                          <SelectItem value="moderate">Moderate (Secondary)</SelectItem>
                          <SelectItem value="weak">Weak (Anecdotal)</SelectItem>
                          <SelectItem value="missing">Missing</SelectItem>
                        </SelectContent>
                      </Select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2 block">Body Content (Markdown)</label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-[400px]">
                    <Textarea 
                      value={editForm.bodyMd || ""} 
                      onChange={e => setEditForm({...editForm, bodyMd: e.target.value})}
                      className="h-full resize-none font-mono text-sm bg-card border-border"
                      placeholder="Write the detailed content here..."
                    />
                    <div className="h-full border border-border rounded-md p-4 overflow-y-auto bg-background/50 prose prose-invert prose-sm max-w-none">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{editForm.bodyMd || "*Preview will appear here*"}</ReactMarkdown>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground gap-4">
              <FileText className="w-12 h-12 opacity-20" />
              <p>Select a block from the outline to edit</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
