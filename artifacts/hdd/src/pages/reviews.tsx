import { useState } from "react";
import { useAppState } from "@/hooks/use-app-state";
import { useListReviews, useCreateReview, useGetReview, useCreateReviewComment, useCreateDecision } from "@workspace/api-client-react";
import { MessageSquare, Plus, CheckCircle, XCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { StatusBadge } from "@/components/ui/status-badge";
import { format } from "date-fns";

export default function Reviews() {
  const { projectId } = useAppState();
  const queryClient = useQueryClient();
  const [selectedReviewId, setSelectedReviewId] = useState<number | null>(null);

  const { data: reviews = [] } = useListReviews(projectId!, { query: { enabled: !!projectId } });

  const createReviewMutation = useCreateReview({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/reviews`] }) }
  });

  const { data: reviewData } = useGetReview(projectId!, selectedReviewId!, {
    query: { enabled: !!(projectId && selectedReviewId) }
  });

  const createCommentMutation = useCreateReviewComment({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/reviews/${selectedReviewId}`] }) }
  });

  const createDecisionMutation = useCreateDecision({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/reviews/${selectedReviewId}`] }) }
  });

  const [newCommentForm, setNewCommentForm] = useState({ commentText: "", category: "message" as any, severity: "medium" as any });

  if (!projectId) return null;

  const comments = reviewData?.comments || [];

  const handleCreateComment = () => {
    if (!selectedReviewId || !newCommentForm.commentText) return;
    createCommentMutation.mutate({
      projectId,
      reviewId: selectedReviewId,
      data: newCommentForm
    });
    setNewCommentForm({ commentText: "", category: "message", severity: "medium" });
  };

  const handleDecision = (commentId: number, type: 'accept'|'reject'|'defer') => {
    createDecisionMutation.mutate({
      projectId,
      reviewId: selectedReviewId!,
      commentId,
      data: { decisionType: type }
    });
  };

  const catColors: Record<string, string> = {
    visual: "bg-blue-500/10 text-blue-400",
    wording: "bg-emerald-500/10 text-emerald-400",
    message: "bg-purple-500/10 text-purple-400",
    evidence: "bg-amber-500/10 text-amber-400",
    structure: "bg-indigo-500/10 text-indigo-400",
  };

  return (
    <div className="h-full flex flex-col bg-background">
      <div className="h-14 px-6 border-b border-border bg-card flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-3">
          <MessageSquare className="w-5 h-5 text-purple-400" />
          <h1 className="font-bold text-foreground tracking-tight">Review Cycles</h1>
        </div>
        <Button size="sm" onClick={() => createReviewMutation.mutate({ projectId, data: { title: "New Review Cycle", reviewType: "slide" } })}>
          <Plus className="w-4 h-4 mr-1" /> Start Review
        </Button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left: Reviews List */}
        <div className="w-1/3 xl:w-1/4 border-r border-border bg-card/30 overflow-y-auto p-4 space-y-3">
          {reviews.map(review => (
            <Card 
              key={review.id} 
              className={`cursor-pointer transition-all ${selectedReviewId === review.id ? 'border-purple-500 bg-purple-500/5 ring-1 ring-purple-500' : 'border-border hover:border-purple-500/50'}`}
              onClick={() => setSelectedReviewId(review.id)}
            >
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground bg-muted px-2 py-0.5 rounded">{review.reviewType}</span>
                  <StatusBadge status={review.status} />
                </div>
                <h3 className="font-semibold text-sm mb-1">{review.title}</h3>
                <p className="text-xs text-muted-foreground">{format(new Date(review.createdAt), 'MMM d, yyyy')}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Right: Comments & Decisions */}
        <div className="flex-1 overflow-y-auto bg-background p-6 lg:p-8">
          {selectedReviewId && reviewData ? (
            <div className="max-w-3xl mx-auto space-y-8">
              <div>
                <h2 className="text-2xl font-bold text-foreground">{reviewData.title}</h2>
                <div className="flex gap-2 mt-2">
                  <StatusBadge status={reviewData.status} />
                  <span className="text-xs text-muted-foreground flex items-center">Created {format(new Date(reviewData.createdAt), 'MMM d, yyyy')}</span>
                </div>
              </div>

              {/* Add Comment */}
              <div className="bg-card border border-border p-4 rounded-xl shadow-sm">
                <Textarea 
                  placeholder="Leave a comment..." 
                  className="bg-background mb-3 resize-none border-border focus-visible:ring-purple-500/30"
                  value={newCommentForm.commentText}
                  onChange={e => setNewCommentForm({...newCommentForm, commentText: e.target.value})}
                />
                <div className="flex justify-between items-center">
                  <div className="flex gap-2">
                    <Select value={newCommentForm.category} onValueChange={v => setNewCommentForm({...newCommentForm, category: v})}>
                      <SelectTrigger className="w-[130px] h-8 text-xs bg-background"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.keys(catColors).map(k => <SelectItem key={k} value={k}>{k.charAt(0).toUpperCase() + k.slice(1)}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Select value={newCommentForm.severity} onValueChange={v => setNewCommentForm({...newCommentForm, severity: v})}>
                      <SelectTrigger className="w-[110px] h-8 text-xs bg-background"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="low">Low</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button size="sm" onClick={handleCreateComment} disabled={createCommentMutation.isPending || !newCommentForm.commentText}>Add Comment</Button>
                </div>
              </div>

              {/* Comments List */}
              <div className="space-y-4">
                {comments.map(comment => (
                  <div key={comment.id} className="border border-border rounded-xl bg-card overflow-hidden">
                    <div className="p-4">
                      <div className="flex gap-2 mb-2">
                        <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded ${catColors[comment.category]}`}>
                          {comment.category}
                        </span>
                        <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded ${comment.severity === 'high' ? 'bg-red-500/10 text-red-500' : 'bg-muted text-muted-foreground'}`}>
                          {comment.severity}
                        </span>
                        <div className="ml-auto">
                           <StatusBadge status={comment.status} />
                        </div>
                      </div>
                      <p className="text-sm text-foreground">{comment.commentText}</p>
                    </div>
                    
                    {/* Decision Section */}
                    <div className="bg-background/50 border-t border-border p-3 px-4">
                      {comment.decision ? (
                        <div className="flex items-center gap-2">
                           {comment.decision.decisionType === 'accept' && <CheckCircle className="w-4 h-4 text-emerald-500" />}
                           {comment.decision.decisionType === 'reject' && <XCircle className="w-4 h-4 text-red-500" />}
                           {comment.decision.decisionType === 'defer' && <Clock className="w-4 h-4 text-amber-500" />}
                           <span className="text-sm font-medium uppercase tracking-wider text-muted-foreground">{comment.decision.decisionType}</span>
                           <span className="text-xs text-muted-foreground ml-auto">{format(new Date(comment.decision.decidedAt), 'MMM d, yyyy')}</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 justify-end">
                           <span className="text-xs font-medium text-muted-foreground mr-auto uppercase tracking-wider">Decision Needed</span>
                           <Button size="sm" variant="outline" className="h-7 text-xs border-emerald-500/30 hover:bg-emerald-500/10 hover:text-emerald-400" onClick={() => handleDecision(comment.id, 'accept')}>Accept</Button>
                           <Button size="sm" variant="outline" className="h-7 text-xs border-amber-500/30 hover:bg-amber-500/10 hover:text-amber-400" onClick={() => handleDecision(comment.id, 'defer')}>Defer</Button>
                           <Button size="sm" variant="outline" className="h-7 text-xs border-red-500/30 hover:bg-red-500/10 hover:text-red-400" onClick={() => handleDecision(comment.id, 'reject')}>Reject</Button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-muted-foreground">Select a review cycle to view comments</div>
          )}
        </div>
      </div>
    </div>
  );
}
