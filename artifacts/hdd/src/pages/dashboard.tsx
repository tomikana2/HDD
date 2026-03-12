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
  Activity,
  Users,
} from "lucide-react";
import { format } from "date-fns";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";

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
      <div className="flex-1 p-10 flex items-center justify-center">
        <div style={{ width: 20, height: 20, border: "2px solid #e4dfd8", borderTopColor: "#8b837a", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
      </div>
    );
  }

  if (!data) return <div className="p-10 text-muted-foreground text-sm">ダッシュボードの読み込みに失敗しました。</div>;

  const { project, counts, driftAlerts, recentActivity } = data;

  const statCards = [
    { label: "未回答の問い",  value: counts.openRq,             sub: `全 ${counts.openRq + (counts.hypotheses ?? 0)} 件中`,  icon: HelpCircle,    link: "/questions" },
    { label: "仮説",          value: counts.hypotheses,          sub: `${counts.validatedHypotheses ?? 0} 件検証済`,          icon: Lightbulb,     link: "/hypotheses" },
    { label: "未解決ギャップ",value: counts.openGaps,            sub: "",                                                      icon: Target,        link: "/tasks" },
    { label: "アクティブタスク", value: counts.openTasks,        sub: "",                                                      icon: CheckCircle2,  link: "/tasks" },
    { label: "ソース",        value: counts.sources,             sub: "",                                                      icon: FileText,      link: "/evidence" },
    { label: "レビュー",      value: counts.reviews,             sub: "",                                                      icon: MessageSquare, link: "/reviews" },
  ];

  return (
    <div className="p-10 max-w-5xl mx-auto space-y-10">

      {/* Header */}
      <div className="border-b border-border pb-8 flex justify-between items-start">
        <div>
          <p className="text-xs font-medium text-muted-foreground tracking-widest uppercase mb-3">Project</p>
          <h1 className="text-2xl font-medium text-foreground tracking-tight mb-3">{project.title}</h1>
          <div className="flex flex-wrap items-center gap-4 text-muted-foreground text-xs">
            {project.objective && (
              <span className="flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5" /> {project.objective}
              </span>
            )}
            {project.audience && (
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" /> {project.audience}
              </span>
            )}
            <span className="px-2 py-0.5 border border-border text-muted-foreground text-xs tracking-widest uppercase" style={{ borderRadius: 2 }}>
              {project.phase}
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href="/evidence">
            <Button variant="outline" size="sm" className="text-xs h-8 rounded-sm">
              ソース追加
            </Button>
          </Link>
          <Link href="/hypotheses">
            <Button size="sm" className="text-xs h-8 rounded-sm">
              仮説作成
            </Button>
          </Link>
        </div>
      </div>

      {/* Drift alerts */}
      {driftAlerts.length > 0 && (
        <div style={{ border: "1px solid #e4dfd8", borderLeft: "3px solid #b87878", borderRadius: 3, background: "#fff", padding: "16px 20px" }}>
          <div className="flex items-center gap-2 mb-4">
            <AlertCircle style={{ width: 14, height: 14, color: "#b87878" }} />
            <p style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", color: "#b87878" }}>
              {driftAlerts.length} 件の同期の問題
            </p>
          </div>
          <div className="space-y-2">
            {driftAlerts.map(alert => (
              <div key={alert.id} className="flex items-center justify-between py-2 border-t border-border">
                <span className="text-sm text-foreground">{alert.summary}</span>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" className="h-7 text-xs rounded-sm"
                    onClick={() => resolveIssueMutation.mutate({ projectId, issueId: alert.id, data: { status: 'ignored' } })}>
                    無視
                  </Button>
                  <Button size="sm" className="h-7 text-xs rounded-sm"
                    onClick={() => resolveIssueMutation.mutate({ projectId, issueId: alert.id, data: { status: 'resolved' } })}>
                    解決
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stats */}
      <div>
        <p className="text-xs font-medium text-muted-foreground tracking-widest uppercase mb-4">概要</p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-px border border-border" style={{ background: "hsl(33,14%,88%)", borderRadius: 3, overflow: "hidden" }}>
          {statCards.map(stat => (
            <Link key={stat.label} href={stat.link}>
              <div className="bg-card p-6 hover:bg-muted/50 transition-colors cursor-pointer">
                <div className="flex items-start justify-between mb-3">
                  <stat.icon style={{ width: 15, height: 15, color: "hsl(30,6%,52%)" }} />
                </div>
                <p style={{ fontSize: 28, fontWeight: 400, color: "hsl(28,12%,17%)", lineHeight: 1, marginBottom: 6, letterSpacing: "-0.02em" }}>
                  {stat.value}
                </p>
                <p style={{ fontSize: 11, color: "hsl(30,6%,52%)" }}>{stat.label}</p>
                {stat.sub && <p style={{ fontSize: 10, color: "hsl(30,6%,65%)", marginTop: 2 }}>{stat.sub}</p>}
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent activity */}
      <div>
        <p className="text-xs font-medium text-muted-foreground tracking-widest uppercase mb-4">最近のアクティビティ</p>
        <div className="border border-border bg-card" style={{ borderRadius: 3 }}>
          {recentActivity.length === 0 ? (
            <p className="text-sm text-muted-foreground p-8 text-center">アクティビティはまだありません。</p>
          ) : (
            <div>
              {recentActivity.map((activity, i) => (
                <div key={activity.id} className="flex gap-5 px-6 py-4" style={{ borderBottom: i < recentActivity.length - 1 ? "1px solid hsl(33,14%,88%)" : "none" }}>
                  <div className="flex flex-col items-center pt-1.5" style={{ flexShrink: 0 }}>
                    <div style={{ width: 6, height: 6, borderRadius: "50%", background: "hsl(33,14%,88%)", border: "1.5px solid hsl(30,6%,52%)", flexShrink: 0 }} />
                  </div>
                  <div>
                    <p className="text-sm text-foreground leading-relaxed">{activity.description}</p>
                    <p className="text-xs text-muted-foreground mt-1">{format(new Date(activity.createdAt), 'M月 d日 H:mm')}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
