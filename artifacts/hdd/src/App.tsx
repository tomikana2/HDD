import { Switch, Route, Router as WouterRouter, Link, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppStateProvider, useAppState } from "@/hooks/use-app-state";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Questions from "@/pages/questions";
import Evidence from "@/pages/evidence";
import Hypotheses from "@/pages/hypotheses";
import Outline from "@/pages/outline";
import Slides from "@/pages/slides";
import Reviews from "@/pages/reviews";
import Gaps from "@/pages/gaps";
import Interviews from "@/pages/interviews";
import SettingsPage from "@/pages/settings";
import MapPage from "@/pages/map";
import {
  LayoutDashboard,
  HelpCircle,
  Database,
  Lightbulb,
  AlignLeft,
  Presentation,
  MessageSquare,
  Target,
  Mic,
  Settings,
  FolderOpen,
  Building2,
  ChevronDown,
  GitFork,
} from "lucide-react";
import { useListWorkspaces, useListProjects } from "@workspace/api-client-react";
import { useState } from "react";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

const navItems = [
  { path: "/", label: "Knowledge Map", icon: GitFork },
  { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { path: "/questions", label: "Research Questions", icon: HelpCircle },
  { path: "/evidence", label: "Evidence", icon: Database },
  { path: "/hypotheses", label: "Hypotheses", icon: Lightbulb },
  { path: "/outline", label: "Outline", icon: AlignLeft },
  { path: "/slides", label: "Slides", icon: Presentation },
  { path: "/reviews", label: "Reviews", icon: MessageSquare },
  { path: "/tasks", label: "Gaps & Tasks", icon: Target },
  { path: "/interviews", label: "Interviews", icon: Mic },
];

function Sidebar() {
  const [location] = useLocation();
  const { workspaceId, projectId, setWorkspaceId, setProjectId } = useAppState();
  const [wsOpen, setWsOpen] = useState(false);
  const [projOpen, setProjOpen] = useState(false);

  const { data: workspaces = [] } = useListWorkspaces();
  const { data: allProjects = [] } = useListProjects({
    query: { enabled: !!workspaceId }
  });
  const projects = allProjects.filter(p => p.workspaceId === workspaceId);

  const activeWs = workspaces.find(w => w.id === workspaceId);
  const activeProj = allProjects.find(p => p.id === projectId);

  return (
    <aside className="w-56 shrink-0 bg-background border-r border-border/50 flex flex-col h-full">
      <div className="p-4 border-b border-border/50">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-7 h-7 rounded-lg bg-primary/20 flex items-center justify-center">
            <Lightbulb className="w-4 h-4 text-primary" />
          </div>
          <span className="font-bold text-foreground tracking-tight text-sm">HDD Platform</span>
        </div>

        <div className="space-y-1">
          <div className="relative">
            <button
              onClick={() => setWsOpen(o => !o)}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all"
            >
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate flex-1 text-left">{activeWs?.name || "Select workspace"}</span>
              <ChevronDown className={`w-3 h-3 shrink-0 transition-transform ${wsOpen ? "rotate-180" : ""}`} />
            </button>
            {wsOpen && (
              <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-popover border border-border rounded-md shadow-lg py-1 max-h-48 overflow-y-auto">
                {workspaces.map(ws => (
                  <button key={ws.id} onClick={() => { setWorkspaceId(ws.id); setProjectId(null); setWsOpen(false); }} className={`w-full text-left px-3 py-2 text-xs hover:bg-muted transition-colors ${ws.id === workspaceId ? "text-primary font-medium" : "text-foreground"}`}>
                    {ws.name}
                  </button>
                ))}
                <Link href="/settings" onClick={() => setWsOpen(false)}>
                  <div className="px-3 py-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors border-t border-border mt-1">
                    + New workspace
                  </div>
                </Link>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              onClick={() => setProjOpen(o => !o)}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all"
              disabled={!workspaceId}
            >
              <FolderOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate flex-1 text-left">{activeProj?.title || "Select project"}</span>
              <ChevronDown className={`w-3 h-3 shrink-0 transition-transform ${projOpen ? "rotate-180" : ""}`} />
            </button>
            {projOpen && workspaceId && (
              <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-popover border border-border rounded-md shadow-lg py-1 max-h-48 overflow-y-auto">
                {projects.map(proj => (
                  <button key={proj.id} onClick={() => { setProjectId(proj.id); setProjOpen(false); }} className={`w-full text-left px-3 py-2 text-xs hover:bg-muted transition-colors ${proj.id === projectId ? "text-primary font-medium" : "text-foreground"}`}>
                    {proj.title}
                  </button>
                ))}
                <Link href="/settings" onClick={() => setProjOpen(false)}>
                  <div className="px-3 py-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors border-t border-border mt-1">
                    + New project
                  </div>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {navItems.map(({ path, label, icon: Icon }) => {
          const isActive = path === "/" ? location === "/" : location.startsWith(path);
          return (
            <Link key={path} href={path}>
              <div className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"}`}>
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-border/50">
        <Link href="/settings">
          <div className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${location === "/settings" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"}`}>
            <Settings className="w-4 h-4 shrink-0" />
            <span>Settings</span>
          </div>
        </Link>
      </div>
    </aside>
  );
}

function NoProject() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-background text-center p-8">
      <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
        <FolderOpen className="w-8 h-8 text-primary" />
      </div>
      <h2 className="text-xl font-bold text-foreground mb-2">No project selected</h2>
      <p className="text-muted-foreground mb-6 max-w-sm">Create or select a workspace and project to get started with Hypothesis-Driven Development.</p>
      <Link href="/settings">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium cursor-pointer hover:bg-primary/90 transition-colors">
          <Settings className="w-4 h-4" />
          Go to Settings
        </div>
      </Link>
    </div>
  );
}

function ProjectGuard({ children }: { children: React.ReactNode }) {
  const { projectId } = useAppState();
  if (!projectId) return <NoProject />;
  return <>{children}</>;
}

function AppLayout() {
  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      <Sidebar />
      <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
        <Switch>
          <Route path="/" component={() => <ProjectGuard><MapPage /></ProjectGuard>} />
          <Route component={() => (
            <div className="flex-1 overflow-y-auto h-full">
              <Switch>
                <Route path="/dashboard" component={() => <ProjectGuard><Dashboard /></ProjectGuard>} />
                <Route path="/questions" component={() => <ProjectGuard><Questions /></ProjectGuard>} />
                <Route path="/evidence" component={() => <ProjectGuard><Evidence /></ProjectGuard>} />
                <Route path="/hypotheses" component={() => <ProjectGuard><Hypotheses /></ProjectGuard>} />
                <Route path="/outline" component={() => <ProjectGuard><Outline /></ProjectGuard>} />
                <Route path="/slides" component={() => <ProjectGuard><Slides /></ProjectGuard>} />
                <Route path="/reviews" component={() => <ProjectGuard><Reviews /></ProjectGuard>} />
                <Route path="/tasks" component={() => <ProjectGuard><Gaps /></ProjectGuard>} />
                <Route path="/interviews" component={() => <ProjectGuard><Interviews /></ProjectGuard>} />
                <Route path="/settings" component={SettingsPage} />
                <Route component={NotFound} />
              </Switch>
            </div>
          )} />
        </Switch>
      </main>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppStateProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <AppLayout />
          </WouterRouter>
        </AppStateProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
