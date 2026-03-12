import { useState } from "react";
import { useAppState } from "@/hooks/use-app-state";
import { useListReviews, useCreateReview, useGetReview, useCreateReviewComment, useCreateDecision } from "@workspace/api-client-react";
import { MessageSquare, Plus, CheckCircle, XCircle, Clock } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

const C = {
  bg: "#f8f6f3", white: "#ffffff", text: "#2d2924", muted: "#8b837a",
  border: "#e4dfd8", primary: "#362f29", red: "#b94040", amber: "#b07d2e",
  green: "#3a6b3a", violet: "#6b4db0",
};

const STATUS_COLORS: Record<string, string> = {
  pending: C.amber, open: C.amber, closed: C.muted, completed: C.green,
  accepted: C.green, rejected: C.red, deferred: C.amber,
};

const CAT_COLORS: Record<string, string> = {
  visual: "#3a6b9a", wording: C.green, message: C.violet,
  evidence: C.amber, structure: "#5a5a9a",
};

const SEV_COLORS: Record<string, string> = {
  high: C.red, medium: C.amber, low: C.muted,
};

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <span style={{
      display: "inline-block", padding: "1px 6px", borderRadius: 2,
      fontSize: 9, fontWeight: 700, letterSpacing: "0.05em",
      color, border: `1px solid ${color}`, textTransform: "uppercase" as const,
    }}>
      {label}
    </span>
  );
}

const fld: React.CSSProperties = {
  width: "100%", boxSizing: "border-box" as const,
  background: C.bg, border: `1px solid ${C.border}`, borderRadius: 2,
  padding: "8px 10px", fontSize: 13, color: C.text,
  fontFamily: "'Inter','Noto Sans JP',sans-serif", outline: "none",
};

const sel: React.CSSProperties = { ...fld };

export default function Reviews() {
  const { projectId } = useAppState();
  const queryClient = useQueryClient();
  const [selectedReviewId, setSelectedReviewId] = useState<number | null>(null);
  const [commentForm, setCommentForm] = useState({ commentText: "", category: "message" as any, severity: "medium" as any });

  const { data: reviews = [] } = useListReviews(projectId!, { query: { enabled: !!projectId } });

  const createReviewMutation = useCreateReview({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/reviews`] }) }
  });

  const { data: reviewData } = useGetReview(projectId!, selectedReviewId!, {
    query: { enabled: !!(projectId && selectedReviewId) }
  });

  const createCommentMutation = useCreateReviewComment({
    mutation: { onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/reviews/${selectedReviewId}`] });
      setCommentForm({ commentText: "", category: "message", severity: "medium" });
    }}
  });

  const createDecisionMutation = useCreateDecision({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/reviews/${selectedReviewId}`] }) }
  });

  if (!projectId) return null;

  const comments = reviewData?.comments || [];

  const handleComment = () => {
    if (!selectedReviewId || !commentForm.commentText) return;
    createCommentMutation.mutate({ projectId, reviewId: selectedReviewId, data: commentForm });
  };

  const handleDecision = (commentId: number, type: "accept" | "reject" | "defer") => {
    createDecisionMutation.mutate({ projectId, reviewId: selectedReviewId!, commentId, data: { decisionType: type } });
  };

  return (
    <div style={{ height: "100%", display: "flex", fontFamily: "'Inter','Noto Sans JP',sans-serif", background: C.bg }}>
      {/* Left list */}
      <div style={{ width: 280, minWidth: 240, borderRight: `1px solid ${C.border}`, display: "flex", flexDirection: "column", background: C.white }}>
        <div style={{ padding: "14px 14px 10px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <MessageSquare style={{ width: 13, height: 13, color: C.muted }} />
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase", color: C.text }}>REVIEWS</span>
          </div>
          <button
            onClick={() => createReviewMutation.mutate({ projectId, data: { title: "New Review Cycle", reviewType: "slide" } })}
            style={{ display: "flex", alignItems: "center", gap: 4, padding: "4px 9px", borderRadius: 2, border: `1px solid ${C.border}`, background: C.white, color: C.text, cursor: "pointer", fontSize: 11 }}
          >
            <Plus style={{ width: 10, height: 10 }} /> 追加
          </button>
        </div>

        <div style={{ flex: 1, overflowY: "auto" }}>
          {reviews.map(review => (
            <button
              key={review.id}
              onClick={() => setSelectedReviewId(review.id)}
              style={{
                display: "block", width: "100%", textAlign: "left",
                padding: "10px 14px", background: "none", border: "none", cursor: "pointer",
                borderLeft: selectedReviewId === review.id ? `3px solid ${C.primary}` : "3px solid transparent",
                borderBottom: `1px solid ${C.border}`,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.06em", color: C.muted, fontWeight: 600 }}>{review.reviewType}</span>
                <Badge label={review.status} color={STATUS_COLORS[review.status] ?? C.muted} />
              </div>
              <p style={{ fontSize: 12, fontWeight: 600, color: C.text, margin: "0 0 4px" }}>{review.title}</p>
              <p style={{ fontSize: 10, color: C.muted }}>{format(new Date(review.createdAt), "MMM d, yyyy")}</p>
            </button>
          ))}
          {reviews.length === 0 && (
            <p style={{ padding: "24px 16px", color: C.muted, fontSize: 12, textAlign: "center" }}>レビューなし</p>
          )}
        </div>
      </div>

      {/* Right detail */}
      <div style={{ flex: 1, overflowY: "auto", padding: "28px 36px", background: C.bg }}>
        {selectedReviewId && reviewData ? (
          <div style={{ maxWidth: 680, margin: "0 auto" }}>
            <div style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: C.text, margin: "0 0 8px" }}>{reviewData.title}</h2>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Badge label={reviewData.status} color={STATUS_COLORS[reviewData.status] ?? C.muted} />
                <span style={{ fontSize: 10, color: C.muted }}>Created {format(new Date(reviewData.createdAt), "MMM d, yyyy")}</span>
              </div>
            </div>

            {/* Add comment form */}
            <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 2, padding: 16, marginBottom: 24 }}>
              <textarea
                rows={3}
                placeholder="コメントを追加..."
                value={commentForm.commentText}
                onChange={e => setCommentForm({ ...commentForm, commentText: e.target.value })}
                style={{ ...fld, resize: "vertical" as const, marginBottom: 10 }}
              />
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", gap: 8 }}>
                  <select value={commentForm.category} onChange={e => setCommentForm({ ...commentForm, category: e.target.value })} style={{ ...sel, width: 120, padding: "5px 8px", fontSize: 12 }}>
                    <option value="visual">Visual</option>
                    <option value="wording">Wording</option>
                    <option value="message">Message</option>
                    <option value="evidence">Evidence</option>
                    <option value="structure">Structure</option>
                  </select>
                  <select value={commentForm.severity} onChange={e => setCommentForm({ ...commentForm, severity: e.target.value })} style={{ ...sel, width: 100, padding: "5px 8px", fontSize: 12 }}>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
                <button
                  onClick={handleComment}
                  disabled={createCommentMutation.isPending || !commentForm.commentText}
                  style={{ padding: "6px 14px", borderRadius: 2, border: "none", background: C.primary, color: "#fff", cursor: "pointer", fontSize: 11, fontWeight: 500 }}
                >
                  コメント追加
                </button>
              </div>
            </div>

            {/* Comments */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {comments.map((comment: any) => (
                <div key={comment.id} style={{ background: C.white, border: `1px solid ${C.border}`, borderLeft: `3px solid ${CAT_COLORS[comment.category] ?? C.muted}`, borderRadius: 2, overflow: "hidden" }}>
                  <div style={{ padding: "10px 14px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                      <Badge label={comment.category} color={CAT_COLORS[comment.category] ?? C.muted} />
                      <Badge label={comment.severity} color={SEV_COLORS[comment.severity] ?? C.muted} />
                      <div style={{ marginLeft: "auto" }}>
                        <Badge label={comment.status} color={STATUS_COLORS[comment.status] ?? C.muted} />
                      </div>
                    </div>
                    <p style={{ fontSize: 13, color: C.text, lineHeight: 1.6, margin: 0 }}>{comment.commentText}</p>
                  </div>

                  {/* Decision */}
                  <div style={{ padding: "8px 14px", borderTop: `1px solid ${C.border}`, background: C.bg, display: "flex", alignItems: "center", gap: 8 }}>
                    {comment.decision ? (
                      <>
                        {comment.decision.decisionType === "accept" && <CheckCircle style={{ width: 12, height: 12, color: C.green }} />}
                        {comment.decision.decisionType === "reject" && <XCircle style={{ width: 12, height: 12, color: C.red }} />}
                        {comment.decision.decisionType === "defer"  && <Clock  style={{ width: 12, height: 12, color: C.amber }} />}
                        <span style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.06em" }}>{comment.decision.decisionType}</span>
                        <span style={{ fontSize: 10, color: C.muted, marginLeft: "auto" }}>{format(new Date(comment.decision.decidedAt), "MMM d, yyyy")}</span>
                      </>
                    ) : (
                      <>
                        <span style={{ fontSize: 10, color: C.muted, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginRight: "auto" }}>Decision needed</span>
                        {([["accept", C.green], ["defer", C.amber], ["reject", C.red]] as const).map(([type, color]) => (
                          <button
                            key={type}
                            onClick={() => handleDecision(comment.id, type as any)}
                            style={{ padding: "3px 9px", borderRadius: 2, border: `1px solid ${color}`, background: "none", color, cursor: "pointer", fontSize: 10, fontWeight: 600, textTransform: "uppercase" }}
                          >
                            {type}
                          </button>
                        ))}
                      </>
                    )}
                  </div>
                </div>
              ))}
              {comments.length === 0 && (
                <p style={{ color: C.muted, fontSize: 12, textAlign: "center", padding: "20px 0" }}>コメントがありません</p>
              )}
            </div>
          </div>
        ) : (
          <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: C.muted }}>
            <MessageSquare style={{ width: 36, height: 36, marginBottom: 12, opacity: 0.35 }} />
            <p style={{ fontSize: 13 }}>レビューを選択してください</p>
          </div>
        )}
      </div>
    </div>
  );
}
