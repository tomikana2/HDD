import { useAppState } from "@/hooks/use-app-state";
import { useGetProjectDashboard, useUpdateSyncIssue } from "@workspace/api-client-react";
import { 
  AlertCircle, 
  HelpCircle, 
  Lightbulb, 
  CheckCircle2, 
  Target, 
  FileText, 
  MessageSquare,
  ArrowRight,
  Activity
} from "lucide-react";
import { format } from "date-fns";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { projectId } = useAppState();
  const queryClient = useQueryClient();
  const { data, isLoading } = useGetProjectDashboard(projectId!, {
    query: { enabled: !!projectId }
  });

  const resolveIssueMutation = useUpdateSyncIssue({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/dashboard`] });
      }
    }
  });

  if (!projectId) return null;
  
  if (isLoading) {
    return (
      <div className="flex-1 p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!data) return <div className="p-8">Error loading dashboard</div>;

  const { project, counts, driftAlerts, recentActivity } = data;

  const statCards = [
    { label: "Open Questions", value: counts.openRq, icon: HelpCircle, color: "text-blue-400", bg: "bg-blue-400/10", link: "/questions" },
    { label: "Hypotheses", value: counts.hypotheses, subValue: `${counts.validatedHypotheses} validated`, icon: Lightbulb, color: "text-amber-400", bg: "bg-amber-400/10", link: "/hypotheses" },
    { label: "Open Gaps", value: counts.openGaps, icon: Target, color: "text-red-400", bg: "bg-red-400/10", link: "/tasks" },
    { label: "Active Tasks", value: counts.openTasks, icon: CheckCircle2, color: "text-emerald-400", bg: "bg-emerald-400/10", link: "/tasks" },
    { label: "Sources", value: counts.sources, icon: FileText, color: "text-indigo-400", bg: "bg-indigo-400/10", link: "/evidence" },
    { label: "Open Reviews", value: counts.reviews, icon: MessageSquare, color: "text-purple-400", bg: "bg-purple-400/10", link: "/reviews" },
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">{project.title}</h1>
          <div className="mt-2 flex items-center gap-4 text-muted-foreground text-sm">
            <span className="flex items-center gap-1.5"><Target className="w-4 h-4" /> {project.objective || 'No objective set'}</span>
            <span className="flex items-center gap-1.5"><Users className="w-4 h-4" /> {project.audience || 'No audience set'}</span>
            <span className="px-2 py-0.5 bg-primary/10 text-primary rounded text-xs font-semibold uppercase tracking-wider">{project.phase}</span>
          </div>
        </div>
        <div className="flex gap-3">
          <Link href="/evidence"><Button variant="outline" className="border-border">Add Source</Button></Link>
          <Link href="/hypotheses"><Button>Create Hypothesis</Button></Link>
        </div>
      </div>

      {/* Drift Alerts */}
      {driftAlerts.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-red-500/20 bg-red-500/5 shadow-lg shadow-red-500/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-red-400 flex items-center gap-2 text-base">
                <AlertCircle className="w-5 h-5" /> 
                {driftAlerts.length} Sync Issues Detected
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {driftAlerts.map(alert => (
                <div key={alert.id} className="flex items-center justify-between bg-background p-3 rounded-lg border border-red-500/10">
                  <span className="text-sm font-medium text-foreground">{alert.summary}</span>
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      className="h-8 text-xs hover:bg-red-500/20 hover:text-red-400"
                      onClick={() => resolveIssueMutation.mutate({ projectId, issueId: alert.id, data: { status: 'ignored' } })}
                    >
                      Ignore
                    </Button>
                    <Button 
                      size="sm" 
                      className="h-8 text-xs bg-red-500 hover:bg-red-600 text-white"
                      onClick={() => resolveIssueMutation.mutate({ projectId, issueId: alert.id, data: { status: 'resolved' } })}
                    >
                      Resolve
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.05 }}>
            <Link href={stat.link}>
              <Card className="hover:bg-muted/50 transition-colors cursor-pointer border-border/50 group">
                <CardContent className="p-6 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">{stat.label}</p>
                    <div className="flex items-baseline gap-2">
                      <h3 className="text-3xl font-bold tracking-tight text-foreground">{stat.value}</h3>
                      {stat.subValue && <span className="text-xs text-muted-foreground">{stat.subValue}</span>}
                    </div>
                  </div>
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.bg} ${stat.color} group-hover:scale-110 transition-transform`}>
                    <stat.icon className="w-6 h-6" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* Recent Activity */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><Activity className="w-5 h-5 text-muted-foreground" /> Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {recentActivity.map((activity, i) => (
              <div key={activity.id} className="flex gap-4 items-start group">
                <div className="flex flex-col items-center mt-1">
                  <div className="w-2 h-2 rounded-full bg-primary ring-4 ring-primary/10 group-hover:ring-primary/30 transition-all"></div>
                  {i !== recentActivity.length - 1 && <div className="w-px h-full bg-border my-1"></div>}
                </div>
                <div className="pb-4">
                  <p className="text-sm text-foreground">{activity.description}</p>
                  <p className="text-xs text-muted-foreground mt-1">{format(new Date(activity.createdAt), 'MMM d, h:mm a')}</p>
                </div>
              </div>
            ))}
            {recentActivity.length === 0 && (
              <p className="text-sm text-muted-foreground py-4 text-center">No recent activity found in this project.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Just an icon filler since I forgot to import it from lucide
function Users(props: any) {
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinelinejoin="round" {...props}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
}
