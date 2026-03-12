import { useState } from "react";
import { useAppState } from "@/hooks/use-app-state";
import { useListSources, useCreateSource, useListExtracts, useCreateExtract } from "@workspace/api-client-react";
import { Database, FileText, Link as LinkIcon, FileAudio, FileSpreadsheet, Plus, Quote, Tag } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

export default function Evidence() {
  const { projectId } = useAppState();
  const queryClient = useQueryClient();
  const [selectedSourceId, setSelectedSourceId] = useState<number | null>(null);

  const { data: sources = [], isLoading: isLoadingSources } = useListSources(projectId!, { query: { enabled: !!projectId } });
  const { data: allExtracts = [], isLoading: isLoadingExtracts } = useListExtracts(projectId!, { query: { enabled: !!projectId } });

  const createSourceMutation = useCreateSource({
    mutation: { onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/sources`] });
      setSelectedSourceId(data.id);
    }}
  });

  const createExtractMutation = useCreateExtract({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/extracts`] }) }
  });

  const [newExtractForm, setNewExtractForm] = useState({ content: "", extractType: "fact" as any, confidence: 80 });

  if (!projectId) return null;

  const selectedSource = sources.find(s => s.id === selectedSourceId);
  const sourceExtracts = allExtracts.filter(e => e.sourceId === selectedSourceId);

  const getSourceIcon = (type: string) => {
    switch (type) {
      case 'pdf': return <FileText className="w-4 h-4 text-red-400" />;
      case 'url': return <LinkIcon className="w-4 h-4 text-blue-400" />;
      case 'transcript': return <FileAudio className="w-4 h-4 text-amber-400" />;
      case 'spreadsheet': return <FileSpreadsheet className="w-4 h-4 text-emerald-400" />;
      default: return <FileText className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const handleCreateExtract = () => {
    if (!selectedSourceId || !newExtractForm.content) return;
    createExtractMutation.mutate({
      projectId,
      data: {
        sourceId: selectedSourceId,
        content: newExtractForm.content,
        extractType: newExtractForm.extractType,
        confidence: newExtractForm.confidence
      }
    });
    setNewExtractForm({ content: "", extractType: "fact", confidence: 80 });
  };

  return (
    <div className="h-full flex flex-col bg-background">
       <div className="h-14 px-6 border-b border-border bg-card flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-3">
          <Database className="w-5 h-5 text-emerald-400" />
          <h1 className="font-bold text-foreground tracking-tight">Evidence Library</h1>
        </div>
        <Button size="sm" onClick={() => createSourceMutation.mutate({ projectId, data: { title: "New Source", sourceType: "url", tags: [] } })}>
          <Plus className="w-4 h-4 mr-1" /> Add Source
        </Button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left: Source List */}
        <div className="w-1/3 xl:w-1/4 border-r border-border bg-card/30 overflow-y-auto">
          <div className="p-4">
            <Input placeholder="Search sources..." className="bg-background border-border mb-4" />
            <div className="space-y-2">
              {sources.map(source => (
                <div 
                  key={source.id} 
                  onClick={() => setSelectedSourceId(source.id)}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${selectedSourceId === source.id ? 'bg-primary/10 border-primary' : 'bg-card border-border hover:border-primary/30'}`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    {getSourceIcon(source.sourceType)}
                    <span className="text-xs font-mono font-medium text-muted-foreground uppercase">{source.sourceType}</span>
                  </div>
                  <h3 className="font-semibold text-sm line-clamp-2 leading-snug">{source.title}</h3>
                  <div className="mt-2 flex gap-1 flex-wrap">
                    {source.tags.map(tag => (
                       <span key={tag} className="text-[9px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded flex items-center gap-1"><Tag className="w-2.5 h-2.5"/> {tag}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Extracts */}
        <div className="flex-1 overflow-y-auto bg-background p-6 lg:p-8">
          {selectedSource ? (
            <div className="max-w-3xl mx-auto space-y-8">
              {/* Source Header */}
              <div>
                 <div className="flex items-center gap-2 mb-2">
                    {getSourceIcon(selectedSource.sourceType)}
                    <span className="text-sm font-mono text-muted-foreground uppercase tracking-wider">{selectedSource.sourceType}</span>
                    <span className="text-sm text-muted-foreground mx-2">•</span>
                    <span className="text-sm text-muted-foreground">Added {format(new Date(selectedSource.createdAt), 'MMM d, yyyy')}</span>
                 </div>
                 <h2 className="text-2xl font-bold">{selectedSource.title}</h2>
                 {selectedSource.url && <a href={selectedSource.url} target="_blank" rel="noreferrer" className="text-sm text-primary hover:underline flex items-center gap-1 mt-2"><LinkIcon className="w-3 h-3"/> {selectedSource.url}</a>}
              </div>

              {/* Create Extract Form */}
              <Card className="border-border bg-card/50 shadow-inner">
                <CardContent className="p-4 space-y-4">
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-2"><Quote className="w-4 h-4 text-primary" /> Extract Insight</h3>
                  <Textarea 
                    value={newExtractForm.content}
                    onChange={e => setNewExtractForm({...newExtractForm, content: e.target.value})}
                    placeholder="Paste a quote or type an insight derived from this source..."
                    className="bg-background min-h-[100px] border-primary/20 focus-visible:ring-primary/20"
                  />
                  <div className="flex items-center justify-between">
                    <div className="flex gap-3">
                      <Select value={newExtractForm.extractType} onValueChange={v => setNewExtractForm({...newExtractForm, extractType: v})}>
                        <SelectTrigger className="w-[120px] bg-background h-8"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="fact">Fact</SelectItem>
                          <SelectItem value="quote">Quote</SelectItem>
                          <SelectItem value="insight">Insight</SelectItem>
                        </SelectContent>
                      </Select>
                      <Input 
                        type="number" 
                        className="w-[100px] h-8 bg-background" 
                        placeholder="Conf %" 
                        value={newExtractForm.confidence} 
                        onChange={e => setNewExtractForm({...newExtractForm, confidence: parseInt(e.target.value)})}
                        min={0} max={100}
                      />
                    </div>
                    <Button size="sm" onClick={handleCreateExtract} disabled={createExtractMutation.isPending || !newExtractForm.content}>Save Extract</Button>
                  </div>
                </CardContent>
              </Card>

              {/* Extracts List */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-widest border-b border-border pb-2">Saved Extracts ({sourceExtracts.length})</h3>
                {sourceExtracts.map(extract => (
                  <div key={extract.id} className="p-4 rounded-lg border border-border bg-card shadow-sm hover:border-primary/30 transition-colors group">
                    <div className="flex justify-between items-start mb-2">
                       <span className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded">{extract.extractType}</span>
                       <span className="text-xs text-muted-foreground font-mono">Conf: {extract.confidence}%</span>
                    </div>
                    <p className="text-foreground text-sm leading-relaxed">{extract.content}</p>
                    <div className="mt-3 pt-3 border-t border-border/50 flex justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="sm" className="h-6 text-xs text-muted-foreground">Link to Hypothesis</Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-muted-foreground">Select a source to view its extracts</div>
          )}
        </div>
      </div>
    </div>
  );
}
