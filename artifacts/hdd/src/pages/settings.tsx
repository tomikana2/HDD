import { useState } from "react";
import { useAppState } from "@/hooks/use-app-state";
import { useListWorkspaces, useCreateWorkspace, useListProjects, useCreateProject, useUpdateProject } from "@workspace/api-client-react";
import { Settings, Plus, FolderOpen, Building2, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";

export default function SettingsPage() {
  const { workspaceId, projectId, setWorkspaceId, setProjectId } = useAppState();
  const queryClient = useQueryClient();
  const [wsForm, setWsForm] = useState({ name: "", description: "" });
  const [projForm, setProjForm] = useState({ title: "", description: "", objective: "", audience: "" });
  const [showWsForm, setShowWsForm] = useState(false);
  const [showProjForm, setShowProjForm] = useState(false);

  const { data: workspaces = [] } = useListWorkspaces();
  const { data: allProjects = [] } = useListProjects({ query: { enabled: !!workspaceId } });
  const projects = allProjects.filter(p => p.workspaceId === workspaceId);

  const createWsMutation = useCreateWorkspace({
    mutation: { onSuccess: (data) => { queryClient.invalidateQueries({ queryKey: ["/api/workspaces"] }); setWorkspaceId(data.id); setShowWsForm(false); setWsForm({ name: "", description: "" }); }}
  });

  const createProjMutation = useCreateProject({
    mutation: { onSuccess: (data) => { queryClient.invalidateQueries({ queryKey: ["/api/projects"] }); setProjectId(data.id); setShowProjForm(false); setProjForm({ title: "", description: "", objective: "", audience: "" }); }}
  });

  const activeWorkspace = workspaces.find(w => w.id === workspaceId);
  const activeProject = projects.find(p => p.id === projectId);

  return (
    <div className="p-8 max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Settings className="w-6 h-6 text-muted-foreground" /> Settings
        </h1>
        <p className="text-muted-foreground mt-1">Manage workspaces and projects</p>
      </div>

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Building2 className="w-5 h-5 text-muted-foreground" /> Workspaces
          </CardTitle>
          <CardDescription>Select the active workspace</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {workspaces.map(ws => (
            <button key={ws.id} onClick={() => { setWorkspaceId(ws.id); setProjectId(null); }} className={`w-full text-left p-4 rounded-lg border transition-all flex items-center justify-between group ${ws.id === workspaceId ? "border-primary/50 bg-primary/5" : "border-border/50 hover:border-border hover:bg-muted/30"}`}>
              <div>
                <p className="font-medium text-foreground">{ws.name}</p>
                {ws.description && <p className="text-sm text-muted-foreground mt-0.5">{ws.description}</p>}
              </div>
              {ws.id === workspaceId && <ChevronRight className="w-4 h-4 text-primary" />}
            </button>
          ))}

          {showWsForm ? (
            <div className="space-y-3 p-4 rounded-lg border border-dashed border-border/50 bg-muted/20">
              <Input placeholder="Workspace name" value={wsForm.name} onChange={e => setWsForm(f => ({ ...f, name: e.target.value }))} />
              <Textarea placeholder="Description (optional)" value={wsForm.description} onChange={e => setWsForm(f => ({ ...f, description: e.target.value }))} rows={2} />
              <div className="flex gap-2">
                <Button size="sm" onClick={() => createWsMutation.mutate({ data: { name: wsForm.name, description: wsForm.description } })} disabled={!wsForm.name}>Create</Button>
                <Button size="sm" variant="outline" onClick={() => setShowWsForm(false)}>Cancel</Button>
              </div>
            </div>
          ) : (
            <Button variant="outline" className="w-full" onClick={() => setShowWsForm(true)}>
              <Plus className="w-4 h-4 mr-2" /> New Workspace
            </Button>
          )}
        </CardContent>
      </Card>

      {workspaceId && (
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FolderOpen className="w-5 h-5 text-muted-foreground" /> Projects
            </CardTitle>
            <CardDescription>Projects in {activeWorkspace?.name}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {projects.map(proj => (
              <button key={proj.id} onClick={() => setProjectId(proj.id)} className={`w-full text-left p-4 rounded-lg border transition-all flex items-center justify-between group ${proj.id === projectId ? "border-primary/50 bg-primary/5" : "border-border/50 hover:border-border hover:bg-muted/30"}`}>
                <div>
                  <p className="font-medium text-foreground">{proj.title}</p>
                  {proj.description && <p className="text-sm text-muted-foreground mt-0.5">{proj.description}</p>}
                  <p className="text-xs text-muted-foreground mt-1 uppercase tracking-wider">{proj.phase}</p>
                </div>
                {proj.id === projectId && <ChevronRight className="w-4 h-4 text-primary" />}
              </button>
            ))}

            {showProjForm ? (
              <div className="space-y-3 p-4 rounded-lg border border-dashed border-border/50 bg-muted/20">
                <Input placeholder="Project title" value={projForm.title} onChange={e => setProjForm(f => ({ ...f, title: e.target.value }))} />
                <Textarea placeholder="Description (optional)" value={projForm.description} onChange={e => setProjForm(f => ({ ...f, description: e.target.value }))} rows={2} />
                <Input placeholder="Objective (optional)" value={projForm.objective} onChange={e => setProjForm(f => ({ ...f, objective: e.target.value }))} />
                <Input placeholder="Target audience (optional)" value={projForm.audience} onChange={e => setProjForm(f => ({ ...f, audience: e.target.value }))} />
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => createProjMutation.mutate({ data: { workspaceId: workspaceId!, title: projForm.title, description: projForm.description || undefined, objective: projForm.objective || undefined, audience: projForm.audience || undefined, phase: "research" } })} disabled={!projForm.title || !workspaceId}>Create</Button>
                  <Button size="sm" variant="outline" onClick={() => setShowProjForm(false)}>Cancel</Button>
                </div>
              </div>
            ) : (
              <Button variant="outline" className="w-full" onClick={() => setShowProjForm(true)}>
                <Plus className="w-4 h-4 mr-2" /> New Project
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {activeProject && (
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="text-base">Active Project: {activeProject.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-2 text-sm">
              {activeProject.objective && <div><dt className="text-muted-foreground">Objective</dt><dd className="text-foreground mt-0.5">{activeProject.objective}</dd></div>}
              {activeProject.audience && <div><dt className="text-muted-foreground">Audience</dt><dd className="text-foreground mt-0.5">{activeProject.audience}</dd></div>}
              <div><dt className="text-muted-foreground">Phase</dt><dd className="text-foreground mt-0.5 uppercase tracking-wider text-xs font-semibold">{activeProject.phase}</dd></div>
            </dl>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
