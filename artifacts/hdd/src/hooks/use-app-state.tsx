import { createContext, useContext, useEffect, useState, ReactNode } from "react";

interface AppState {
  workspaceId: number | null;
  projectId: number | null;
  setWorkspaceId: (id: number | null) => void;
  setProjectId: (id: number | null) => void;
}

const AppStateContext = createContext<AppState | undefined>(undefined);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [workspaceId, setWorkspaceId] = useState<number | null>(() => {
    const saved = localStorage.getItem("hdd_workspaceId");
    return saved ? parseInt(saved, 10) : null;
  });
  
  const [projectId, setProjectId] = useState<number | null>(() => {
    const saved = localStorage.getItem("hdd_projectId");
    return saved ? parseInt(saved, 10) : null;
  });

  useEffect(() => {
    if (workspaceId) localStorage.setItem("hdd_workspaceId", workspaceId.toString());
    else localStorage.removeItem("hdd_workspaceId");
  }, [workspaceId]);

  useEffect(() => {
    if (projectId) localStorage.setItem("hdd_projectId", projectId.toString());
    else localStorage.removeItem("hdd_projectId");
  }, [projectId]);

  return (
    <AppStateContext.Provider value={{ workspaceId, projectId, setWorkspaceId, setProjectId }}>
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (context === undefined) {
    throw new Error("useAppState must be used within an AppStateProvider");
  }
  return context;
}
