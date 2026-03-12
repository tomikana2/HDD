import { useState } from "react";
import { useAppState } from "@/hooks/use-app-state";
import { useListSlideDecks, useCreateSlideDeck, useGetSlideDeck, useCreateSlide, useUpdateSlide, useDeleteSlide } from "@workspace/api-client-react";
import { Presentation, Plus, Download, Save, LayoutTemplate, Trash2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { StatusBadge } from "@/components/ui/status-badge";
import { toast } from "@/hooks/use-toast";

export default function Slides() {
  const { projectId } = useAppState();
  const queryClient = useQueryClient();
  const [selectedSlideId, setSelectedSlideId] = useState<number | null>(null);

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
    mutation: { onSuccess: () => {
      setSelectedSlideId(null);
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/slide-decks/${activeDeck?.id}`] });
    }}
  });

  const [editForm, setEditForm] = useState<any>({});

  if (!projectId) return null;

  if (decks.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 bg-background">
        <Presentation className="w-16 h-16 text-muted-foreground mb-4 opacity-50" />
        <h2 className="text-2xl font-bold mb-2">No Slide Decks</h2>
        <p className="text-muted-foreground mb-6">Create a slide deck to start translating your outline into a presentation.</p>
        <Button onClick={() => createDeckMutation.mutate({ projectId, data: { title: "Main Pitch Deck" } })}>
          Create Deck
        </Button>
      </div>
    );
  }

  const slides = deckData?.slides || [];
  const sortedSlides = [...slides].sort((a, b) => a.slideNo - b.slideNo);
  const selectedSlide = slides.find(s => s.id === selectedSlideId);

  const handleSelect = (slide: any) => {
    setSelectedSlideId(slide.id);
    setEditForm({ ...slide });
  };

  const handleSave = () => {
    if (selectedSlide) {
      updateSlideMutation.mutate({
        projectId,
        deckId: activeDeck.id,
        slideId: selectedSlide.id,
        data: {
          title: editForm.title,
          takeaway: editForm.takeaway,
          layoutType: editForm.layoutType,
          bodyContent: editForm.bodyContent,
          speakerNotes: editForm.speakerNotes
        }
      });
    }
  };

  const handleAddSlide = () => {
    const nextNo = sortedSlides.length > 0 ? sortedSlides[sortedSlides.length - 1].slideNo + 1 : 1;
    createSlideMutation.mutate({
      projectId,
      deckId: activeDeck.id,
      data: {
        slideNo: nextNo,
        layoutType: "one_column",
        title: `Slide ${nextNo}`
      }
    });
  };

  return (
    <div className="h-full flex flex-col bg-background">
      <div className="h-14 px-6 border-b border-border bg-card flex justify-between items-center shadow-sm z-10 relative">
        <div className="flex items-center gap-3">
          <Presentation className="w-5 h-5 text-indigo-400" />
          <h1 className="font-bold text-foreground tracking-tight">{activeDeck.title}</h1>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="h-8 border-border" onClick={() => toast({title: "Exporting...", description: "PPTX generation started."})}>
            <Download className="w-4 h-4 mr-2" /> Export PPTX
          </Button>
          <Button size="sm" onClick={handleAddSlide} className="h-8 shadow-md shadow-primary/20">
            <Plus className="w-4 h-4 mr-1" /> Add Slide
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left: Thumbnails */}
        <div className="w-48 xl:w-64 border-r border-border bg-card/50 overflow-y-auto p-4 space-y-4">
          {sortedSlides.map((slide) => (
            <div 
              key={slide.id}
              onClick={() => handleSelect(slide)}
              className={`cursor-pointer group ${selectedSlideId === slide.id ? 'opacity-100' : 'opacity-70 hover:opacity-100'}`}
            >
              <div className="text-[10px] font-mono font-bold text-muted-foreground mb-1 ml-1 flex justify-between items-center">
                <span>{String(slide.slideNo).padStart(2, '0')}</span>
                {slide.syncState === 'drifted' && <span className="w-2 h-2 rounded-full bg-red-500" />}
              </div>
              <div className={`aspect-video rounded-md border-2 bg-background p-2 overflow-hidden flex flex-col transition-all ${selectedSlideId === slide.id ? 'border-primary shadow-lg shadow-primary/20' : 'border-border'}`}>
                <div className="text-[8px] font-bold leading-tight mb-1 truncate">{slide.takeaway || "No takeaway"}</div>
                <div className="flex-1 bg-muted rounded-sm border border-border/50 p-1">
                  <div className="h-1.5 w-1/2 bg-muted-foreground/30 rounded-full mb-1" />
                  <div className="h-1 w-full bg-muted-foreground/20 rounded-full mb-0.5" />
                  <div className="h-1 w-3/4 bg-muted-foreground/20 rounded-full" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Middle: Editor */}
        <div className="flex-1 flex flex-col min-w-0 border-r border-border">
          {selectedSlide ? (
            <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <div className="flex items-center gap-3">
                  <LayoutTemplate className="w-5 h-5 text-muted-foreground" />
                  <Select value={editForm.layoutType} onValueChange={v => setEditForm({...editForm, layoutType: v})}>
                    <SelectTrigger className="w-[160px] h-8 bg-card"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="title">Title Slide</SelectItem>
                      <SelectItem value="one_column">One Column</SelectItem>
                      <SelectItem value="two_column">Two Column</SelectItem>
                      <SelectItem value="bullet_list">Bullet List</SelectItem>
                      <SelectItem value="chart">Chart</SelectItem>
                      <SelectItem value="blank">Blank</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" size="icon" className="text-red-400 hover:text-red-300 hover:bg-red-400/10"
                    onClick={() => { if(confirm("Delete slide?")) deleteSlideMutation.mutate({ projectId, deckId: activeDeck.id, slideId: selectedSlide.id }); }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                  <Button size="sm" onClick={handleSave} disabled={updateSlideMutation.isPending} className="bg-primary text-primary-foreground">
                    <Save className="w-4 h-4 mr-2" /> Save
                  </Button>
                </div>
              </div>

              <div className="space-y-6 max-w-3xl">
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2 block">Main Takeaway (Lead Message)</label>
                  <Textarea 
                    value={editForm.takeaway || ""} 
                    onChange={e => setEditForm({...editForm, takeaway: e.target.value})}
                    className="text-lg font-bold resize-none bg-card min-h-[80px]"
                    placeholder="The core assertion of this slide..."
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2 block">Slide Title</label>
                  <Input 
                    value={editForm.title || ""} 
                    onChange={e => setEditForm({...editForm, title: e.target.value})}
                    className="bg-background"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2 block">Body Content</label>
                  <Textarea 
                    value={editForm.bodyContent || ""} 
                    onChange={e => setEditForm({...editForm, bodyContent: e.target.value})}
                    className="min-h-[200px] font-mono text-sm bg-card resize-y"
                    placeholder="Slide body content, bullet points, or instructions for the chart..."
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2 block">Speaker Notes</label>
                  <Textarea 
                    value={editForm.speakerNotes || ""} 
                    onChange={e => setEditForm({...editForm, speakerNotes: e.target.value})}
                    className="min-h-[100px] bg-background/50 text-muted-foreground"
                    placeholder="Notes for the presenter..."
                  />
                </div>
              </div>
            </div>
          ) : (
             <div className="h-full flex items-center justify-center text-muted-foreground">Select a slide to edit</div>
          )}
        </div>

        {/* Right: Preview Panel (Hidden on smaller screens, can be a toggle) */}
        <div className="hidden xl:flex w-[500px] bg-muted/20 flex-col items-center justify-center p-8 border-l border-border relative overflow-hidden">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
            
            <div className="w-full relative z-10">
              <p className="text-xs font-bold uppercase text-muted-foreground mb-4 text-center tracking-widest">Live HTML Preview</p>
              {selectedSlide ? (
                <div className="aspect-video w-full bg-white rounded-lg shadow-2xl overflow-hidden flex flex-col">
                  {/* Basic HTML Render of the slide spec */}
                  <div className="px-6 py-4 border-b-2 border-indigo-600 bg-slate-50">
                    <h2 className="text-xl font-bold text-slate-900 leading-tight">{editForm.takeaway || "Lead Message Here"}</h2>
                  </div>
                  <div className="flex-1 p-6 flex flex-col">
                    <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-4">{editForm.title || "Slide Title"}</h3>
                    <div className="flex-1 text-slate-700 text-sm whitespace-pre-wrap">
                      {editForm.bodyContent || "Body content..."}
                    </div>
                  </div>
                  <div className="h-8 bg-slate-100 border-t border-slate-200 flex justify-between items-center px-4">
                     <span className="text-[10px] text-slate-400 font-bold">CONFIDENTIAL</span>
                     <span className="text-[10px] text-slate-400">{editForm.slideNo}</span>
                  </div>
                </div>
              ) : (
                <div className="aspect-video w-full border-2 border-dashed border-border rounded-lg flex items-center justify-center backdrop-blur-sm bg-background/50">
                   <p className="text-muted-foreground text-sm">No preview available</p>
                </div>
              )}
            </div>
        </div>
      </div>
    </div>
  );
}
