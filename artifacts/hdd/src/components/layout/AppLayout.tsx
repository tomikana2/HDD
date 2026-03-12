import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  HelpCircle, 
  Database, 
  Lightbulb, 
  AlignLeft, 
  Presentation, 
  MessageSquare, 
  CheckSquare, 
  Users, 
  Network,
  Settings,
  FolderOpen,
  Briefcase
} from "lucide-react";
import { useAppState } from "@/hooks/use-app-state";
import { useListWorkspaces, useListWorkspaceProjects } from "@workspace/api-client-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/" },
  { icon: HelpCircle, label: "Questions", path: "/questions" },
  { icon: Database, label: "Evidence", path: "/evidence" },
  { icon: Lightbulb, label: "Hypotheses", path: "/hypotheses" },
  { icon: AlignLeft, label: "Outline", path: "/outline" },
  { icon: Presentation, label: "Slides", path: "/slides" },
  { icon: MessageSquare, label: "Reviews", path: "/reviews" },
  { icon: CheckSquare, label: "Gaps & Tasks", path: "/tasks" },
  { icon: Users, label: "Interviews", path: "/interviews" },
  { icon: Network, label: "Map", path: "/map" },
];

export function AppLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { workspaceId, projectId, setWorkspaceId, setProjectId } = useAppState();
  
  const { data: workspaces = [] } = useListWorkspaces();
  const { data: projects = [] } = useListWorkspaceProjects(workspaceId || 0, {
    query: { enabled: !!workspaceId }
  });

  // Automatically select first workspace if none selected
  if (!workspaceId && workspaces.length > 0) {
    setWorkspaceId(workspaces[0].id);
  }

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden text-foreground">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card flex flex-col flex-shrink-0">
        <div className="h-16 flex items-center px-6 border-b border-border">
          <div className="flex items-center gap-2 text-primary">
            <Network className="h-6 w-6" />
            <span className="font-bold text-lg tracking-tight">HDD OS</span>
          </div>
        </div>
        
        <div className="p-4 border-b border-border space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <FolderOpen className="h-3.5 w-3.5" /> Workspace
            </label>
            <Select 
              value={workspaceId?.toString() || ""} 
              onValueChange={(v) => {
                setWorkspaceId(parseInt(v));
                setProjectId(null); // reset project when workspace changes
              }}
            >
              <SelectTrigger className="bg-background/50 border-border/50 h-9">
                <SelectValue placeholder="Select workspace..." />
              </SelectTrigger>
              <SelectContent>
                {workspaces.map(w => (
                  <SelectItem key={w.id} value={w.id.toString()}>{w.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Briefcase className="h-3.5 w-3.5" /> Project
            </label>
            <Select 
              value={projectId?.toString() || ""} 
              onValueChange={(v) => setProjectId(parseInt(v))}
              disabled={!workspaceId}
            >
              <SelectTrigger className="bg-background/50 border-border/50 h-9">
                <SelectValue placeholder="Select project..." />
              </SelectTrigger>
              <SelectContent>
                {projects.map(p => (
                  <SelectItem key={p.id} value={p.id.toString()}>{p.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {navItems.map((item) => {
            const isActive = location === item.path || (item.path !== "/" && location.startsWith(item.path));
            return (
              <Link 
                key={item.path} 
                href={projectId ? item.path : "#"}
                className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200
                  ${isActive 
                    ? "bg-primary/10 text-primary" 
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }
                  ${!projectId && "opacity-50 cursor-not-allowed pointer-events-none"}
                `}
              >
                <item.icon className={`h-4 w-4 ${isActive ? "text-primary" : "text-muted-foreground"}`} />
                {item.label}
              </Link>
            );
          })}
        </div>
        
        <div className="p-4 border-t border-border">
          <Link href="/settings" className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-all">
            <Settings className="h-4 w-4" />
            Settings
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 bg-background relative">
        {!projectId && (
          <div className="absolute inset-0 z-50 bg-background/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <div className="max-w-md space-y-6">
              <div className="w-16 h-16 bg-muted rounded-2xl flex items-center justify-center mx-auto shadow-lg border border-border">
                <Briefcase className="h-8 w-8 text-muted-foreground" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-foreground">Select a Project</h2>
                <p className="text-muted-foreground mt-2">
                  Choose a workspace and project from the sidebar to begin, or create a new one.
                </p>
              </div>
              <div className="pt-4 flex justify-center">
                <Button className="shadow-lg shadow-primary/20">
                  Create New Project
                </Button>
              </div>
            </div>
          </div>
        )}
        <div className="flex-1 overflow-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
