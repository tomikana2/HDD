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
  const activeWs   = workspaces.find(w => w.id === workspaceId);
  const activeProj = allProjects.find(p => p.id === projectId);

  return (
    <aside style={{
      width: 220, flexShrink: 0,
      background: "hsl(36,18%,94%)",
      borderRight: "1px solid hsl(33,14%,88%)",
      display: "flex", flexDirection: "column", height: "100%",
      fontFamily: "'Inter','Noto Sans JP',sans-serif",
    }}>
      {/* Brand */}
      <div style={{ padding: "20px 20px 16px", borderBottom: "1px solid hsl(33,14%,88%)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 18 }}>
          <div style={{ width: 6, height: 24, background: "hsl(28,12%,20%)", borderRadius: 1 }} />
          <span style={{ fontSize: 13, fontWeight: 600, color: "hsl(28,12%,17%)", letterSpacing: "0.02em" }}>
            HDD Platform
          </span>
        </div>

        {/* Workspace selector */}
        <div style={{ marginBottom: 6 }}>
          <p style={{ fontSize: 9, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.1em", color: "hsl(30,6%,52%)", marginBottom: 4 }}>
            Workspace
          </p>
          <div style={{ position: "relative" }}>
            <button onClick={() => setWsOpen(o => !o)} style={{
              width: "100%", display: "flex", alignItems: "center", gap: 6,
              padding: "6px 8px", background: "transparent",
              border: "1px solid hsl(33,14%,88%)", borderRadius: 3,
              cursor: "pointer", textAlign: "left",
            }}>
              <Building2 style={{ width: 11, height: 11, color: "hsl(30,6%,52%)", flexShrink: 0 }} />
              <span style={{ flex: 1, fontSize: 12, color: activeWs ? "hsl(28,12%,17%)" : "hsl(30,6%,52%)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {activeWs?.name || "ワークスペースを選択"}
              </span>
              <ChevronDown style={{ width: 10, height: 10, color: "hsl(30,6%,52%)", transform: wsOpen ? "rotate(180deg)" : "none", transition: "transform 0.15s" }} />
            </button>
            {wsOpen && (
              <div style={{
                position: "absolute", top: "100%", left: 0, right: 0, zIndex: 50,
                marginTop: 2, background: "#fff", border: "1px solid hsl(33,14%,88%)",
                borderRadius: 3, boxShadow: "0 4px 16px rgba(44,40,36,0.1)",
                maxHeight: 180, overflowY: "auto",
              }}>
                {workspaces.map(ws => (
                  <button key={ws.id} onClick={() => { setWorkspaceId(ws.id); setProjectId(null); setWsOpen(false); }} style={{
                    width: "100%", textAlign: "left", padding: "8px 12px", fontSize: 12,
                    background: ws.id === workspaceId ? "hsl(35,14%,93%)" : "transparent",
                    color: "hsl(28,12%,17%)", border: "none", cursor: "pointer",
                    fontWeight: ws.id === workspaceId ? 500 : 400,
                  }}>
                    {ws.name}
                  </button>
                ))}
                <Link href="/settings" onClick={() => setWsOpen(false)}>
                  <div style={{ padding: "7px 12px", fontSize: 11, color: "hsl(30,6%,52%)", borderTop: "1px solid hsl(33,14%,88%)", cursor: "pointer" }}>
                    + 新規作成
                  </div>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Project selector */}
        <div>
          <p style={{ fontSize: 9, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.1em", color: "hsl(30,6%,52%)", marginBottom: 4 }}>
            Project
          </p>
          <div style={{ position: "relative" }}>
            <button onClick={() => setProjOpen(o => !o)} disabled={!workspaceId} style={{
              width: "100%", display: "flex", alignItems: "center", gap: 6,
              padding: "6px 8px", background: "transparent",
              border: "1px solid hsl(33,14%,88%)", borderRadius: 3,
              cursor: workspaceId ? "pointer" : "not-allowed", textAlign: "left",
              opacity: workspaceId ? 1 : 0.5,
            }}>
              <FolderOpen style={{ width: 11, height: 11, color: "hsl(30,6%,52%)", flexShrink: 0 }} />
              <span style={{ flex: 1, fontSize: 12, color: activeProj ? "hsl(28,12%,17%)" : "hsl(30,6%,52%)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {activeProj?.title || "プロジェクトを選択"}
              </span>
              <ChevronDown style={{ width: 10, height: 10, color: "hsl(30,6%,52%)", transform: projOpen ? "rotate(180deg)" : "none", transition: "transform 0.15s" }} />
            </button>
            {projOpen && workspaceId && (
              <div style={{
                position: "absolute", top: "100%", left: 0, right: 0, zIndex: 50,
                marginTop: 2, background: "#fff", border: "1px solid hsl(33,14%,88%)",
                borderRadius: 3, boxShadow: "0 4px 16px rgba(44,40,36,0.1)",
                maxHeight: 180, overflowY: "auto",
              }}>
                {projects.map(proj => (
                  <button key={proj.id} onClick={() => { setProjectId(proj.id); setProjOpen(false); }} style={{
                    width: "100%", textAlign: "left", padding: "8px 12px", fontSize: 12,
                    background: proj.id === projectId ? "hsl(35,14%,93%)" : "transparent",
                    color: "hsl(28,12%,17%)", border: "none", cursor: "pointer",
                    fontWeight: proj.id === projectId ? 500 : 400,
                  }}>
                    {proj.title}
                  </button>
                ))}
                <Link href="/settings" onClick={() => setProjOpen(false)}>
                  <div style={{ padding: "7px 12px", fontSize: 11, color: "hsl(30,6%,52%)", borderTop: "1px solid hsl(33,14%,88%)", cursor: "pointer" }}>
                    + 新規作成
                  </div>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: "14px 12px", overflowY: "auto" }}>
        <p style={{ fontSize: 9, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.1em", color: "hsl(30,6%,52%)", padding: "0 8px 10px" }}>
          Navigation
        </p>
        {navItems.map(({ path, label, icon: Icon }) => {
          const isActive = path === "/" ? location === "/" : location.startsWith(path);
          return (
            <Link key={path} href={path}>
              <div style={{
                display: "flex", alignItems: "center", gap: 9,
                padding: "7px 10px", marginBottom: 1,
                borderRadius: 3,
                background: isActive ? "rgba(44,40,36,0.07)" : "transparent",
                borderLeft: isActive ? "2px solid hsl(28,12%,20%)" : "2px solid transparent",
                cursor: "pointer",
                transition: "background 0.1s",
              }}
              onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLDivElement).style.background = "rgba(44,40,36,0.04)"; }}
              onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLDivElement).style.background = "transparent"; }}
              >
                <Icon style={{ width: 14, height: 14, flexShrink: 0, color: isActive ? "hsl(28,12%,17%)" : "hsl(30,6%,52%)" }} />
                <span style={{ fontSize: 12, fontWeight: isActive ? 500 : 400, color: isActive ? "hsl(28,12%,17%)" : "hsl(30,6%,52%)" }}>
                  {label}
                </span>
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Settings footer */}
      <div style={{ padding: "12px", borderTop: "1px solid hsl(33,14%,88%)" }}>
        <Link href="/settings">
          <div style={{
            display: "flex", alignItems: "center", gap: 9, padding: "7px 10px",
            borderRadius: 3, cursor: "pointer",
            background: location === "/settings" ? "rgba(44,40,36,0.07)" : "transparent",
            borderLeft: location === "/settings" ? "2px solid hsl(28,12%,20%)" : "2px solid transparent",
          }}
          onMouseEnter={e => { if (location !== "/settings") (e.currentTarget as HTMLDivElement).style.background = "rgba(44,40,36,0.04)"; }}
          onMouseLeave={e => { if (location !== "/settings") (e.currentTarget as HTMLDivElement).style.background = "transparent"; }}
          >
            <Settings style={{ width: 14, height: 14, color: "hsl(30,6%,52%)" }} />
            <span style={{ fontSize: 12, color: "hsl(30,6%,52%)" }}>Settings</span>
          </div>
        </Link>
      </div>
    </aside>
  );
}

function NoProject() {
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "hsl(38,22%,96%)", padding: 48, textAlign: "center" }}>
      <div style={{ width: 40, height: 40, borderRadius: 4, border: "1px solid hsl(33,14%,88%)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20, background: "#fff" }}>
        <FolderOpen style={{ width: 18, height: 18, color: "hsl(30,6%,52%)" }} />
      </div>
      <h2 style={{ fontSize: 16, fontWeight: 500, color: "hsl(28,12%,17%)", marginBottom: 8, letterSpacing: "-0.01em" }}>
        プロジェクトが選択されていません
      </h2>
      <p style={{ fontSize: 13, color: "hsl(30,6%,52%)", marginBottom: 28, maxWidth: 320, lineHeight: 1.7 }}>
        ワークスペースとプロジェクトを選択または作成して、Hypothesis-Driven Development を開始してください。
      </p>
      <Link href="/settings">
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 6,
          padding: "9px 18px", borderRadius: 3,
          background: "hsl(28,12%,20%)", color: "hsl(38,22%,96%)",
          fontSize: 12, fontWeight: 500, cursor: "pointer", letterSpacing: "0.01em",
        }}>
          <Settings style={{ width: 13, height: 13 }} />
          Settings へ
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
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AppStateProvider>
            <AppLayout />
            <Toaster />
          </AppStateProvider>
        </WouterRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
