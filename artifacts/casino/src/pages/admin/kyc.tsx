import { AdminLayout } from "@/components/layout/admin-layout";
import { ProtectedRoute } from "@/components/auth/protected-route";
import {
  useGetAdminKycList,
  getGetAdminKycListQueryKey,
  useReviewKycSubmission,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import {
  Loader2, CheckCircle2, XCircle, Clock, Eye, Filter,
  UserCheck, FileText, ImageIcon, RefreshCw,
} from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const DOC_TYPE_LABELS: Record<string, string> = {
  government_id: "Government ID",
  proof_of_address: "Proof of Address",
  selfie: "Selfie",
};

function statusBadge(status: string) {
  if (status === "approved") return (
    <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/25 text-xs gap-1 font-semibold">
      <CheckCircle2 className="w-3 h-3" /> Approved
    </Badge>
  );
  if (status === "rejected") return (
    <Badge className="bg-red-500/15 text-red-400 border-red-500/25 text-xs gap-1 font-semibold">
      <XCircle className="w-3 h-3" /> Rejected
    </Badge>
  );
  return (
    <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/25 text-xs gap-1 font-semibold">
      <Clock className="w-3 h-3" /> Pending
    </Badge>
  );
}

function isImage(data: string) {
  return data?.startsWith("data:image/") || data?.startsWith("/9j/") || data?.startsWith("iVBOR");
}

function isPdf(data: string) {
  return data?.startsWith("data:application/pdf") || data?.startsWith("JVBERi");
}

export default function AdminKYC() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [reviewDialog, setReviewDialog] = useState<any | null>(null);
  const [previewDialog, setPreviewDialog] = useState<any | null>(null);
  const [reviewForm, setReviewForm] = useState({ status: "approved", notes: "" });
  const [searchQuery, setSearchQuery] = useState("");

  const { data, isLoading, refetch } = useGetAdminKycList(
    { status: statusFilter !== "all" ? statusFilter : undefined },
    { query: { queryKey: getGetAdminKycListQueryKey({ status: statusFilter !== "all" ? statusFilter : undefined }) } }
  );

  const reviewMutation = useReviewKycSubmission({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetAdminKycListQueryKey() });
        toast({ title: "Review submitted", description: `Document has been ${reviewForm.status}.` });
        setReviewDialog(null);
      },
      onError: (e: any) => {
        toast({ title: "Error", description: e.message || "Failed to submit review", variant: "destructive" });
      },
    },
  });

  const openReview = (sub: any) => {
    setReviewForm({ status: "approved", notes: "" });
    setReviewDialog(sub);
  };

  const submitReview = () => {
    if (!reviewDialog) return;
    reviewMutation.mutate({
      id: reviewDialog.id,
      data: { status: reviewForm.status as "approved" | "rejected", notes: reviewForm.notes || undefined },
    });
  };

  const filteredSubmissions = (data?.submissions ?? []).filter((s: any) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return s.username?.toLowerCase().includes(q) || s.email?.toLowerCase().includes(q);
  });

  // Stats
  const all = data?.submissions ?? [];
  const pendingCount = all.filter((s: any) => s.status === "pending").length;
  const approvedCount = all.filter((s: any) => s.status === "approved").length;
  const rejectedCount = all.filter((s: any) => s.status === "rejected").length;

  return (
    <ProtectedRoute adminOnly>
      <AdminLayout>
        <div className="flex flex-col gap-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <UserCheck className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">KYC Review</h1>
                <p className="text-sm text-muted-foreground">Review and approve identity documents</p>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="gap-2 border-border text-muted-foreground hover:text-white"
              onClick={() => refetch()}
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 flex items-center gap-3">
              <Clock className="w-5 h-5 text-amber-400 flex-shrink-0" />
              <div>
                <p className="text-xl font-bold text-white">{pendingCount}</p>
                <p className="text-xs text-muted-foreground">Pending Review</p>
              </div>
            </div>
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              <div>
                <p className="text-xl font-bold text-white">{approvedCount}</p>
                <p className="text-xs text-muted-foreground">Approved</p>
              </div>
            </div>
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 flex items-center gap-3">
              <XCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
              <div>
                <p className="text-xl font-bold text-white">{rejectedCount}</p>
                <p className="text-xs text-muted-foreground">Rejected</p>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-xs">
              <Input
                placeholder="Search by username or email…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-background border-border pl-4 text-sm h-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[160px] bg-background border-border h-9 text-sm">
                <Filter className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          <Card className="bg-card border-border">
            <CardContent className="p-0">
              {isLoading ? (
                <div className="flex justify-center p-12">
                  <Loader2 className="w-7 h-7 animate-spin text-primary" />
                </div>
              ) : filteredSubmissions.length === 0 ? (
                <div className="text-center p-12">
                  <UserCheck className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-muted-foreground text-sm">No submissions found</p>
                </div>
              ) : (
                <Table>
                  <TableHeader className="bg-sidebar">
                    <TableRow className="border-border">
                      <TableHead className="text-xs">User</TableHead>
                      <TableHead className="text-xs">Document Type</TableHead>
                      <TableHead className="text-xs">File</TableHead>
                      <TableHead className="text-xs">Status</TableHead>
                      <TableHead className="text-xs">Submitted</TableHead>
                      <TableHead className="text-xs">Reviewed</TableHead>
                      <TableHead className="text-right text-xs">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredSubmissions.map((sub: any) => (
                      <TableRow key={sub.id} className="border-border hover:bg-muted/30">
                        <TableCell>
                          <div className="font-medium text-white text-sm">{sub.username}</div>
                          <div className="text-xs text-muted-foreground">{sub.email}</div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 text-sm text-white">
                            <FileText className="w-3.5 h-3.5 text-primary/60" />
                            {DOC_TYPE_LABELS[sub.documentType] ?? sub.documentType}
                          </div>
                        </TableCell>
                        <TableCell>
                          <button
                            onClick={() => setPreviewDialog(sub)}
                            className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 transition-colors font-medium"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            {sub.fileName ?? "View"}
                          </button>
                        </TableCell>
                        <TableCell>{statusBadge(sub.status)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(sub.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {sub.reviewedAt ? new Date(sub.reviewedAt).toLocaleDateString() : "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          {sub.status === "pending" ? (
                            <Button
                              size="sm"
                              className="h-7 text-xs bg-primary hover:bg-primary/90 gap-1.5"
                              onClick={() => openReview(sub)}
                            >
                              Review
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs border-border text-muted-foreground hover:text-white gap-1.5"
                              onClick={() => openReview(sub)}
                            >
                              Re-review
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Document Preview Dialog */}
        <Dialog open={!!previewDialog} onOpenChange={() => setPreviewDialog(null)}>
          <DialogContent className="bg-card border-border text-white max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-primary" />
                Document Preview — {previewDialog && (DOC_TYPE_LABELS[previewDialog.documentType] ?? previewDialog.documentType)}
              </DialogTitle>
              {previewDialog && (
                <p className="text-sm text-muted-foreground">
                  {previewDialog.username} · {previewDialog.fileName}
                </p>
              )}
            </DialogHeader>
            {previewDialog && (
              <div className="mt-2">
                {previewDialog.fileData ? (
                  isPdf(previewDialog.fileData) ? (
                    <div className="flex flex-col items-center gap-3 py-8">
                      <FileText className="w-16 h-16 text-muted-foreground/40" />
                      <p className="text-muted-foreground text-sm">PDF document — cannot preview inline</p>
                      <a
                        href={previewDialog.fileData.startsWith("data:") ? previewDialog.fileData : `data:application/pdf;base64,${previewDialog.fileData}`}
                        download={previewDialog.fileName}
                        className="text-primary hover:text-primary/80 text-sm font-medium underline"
                      >
                        Download PDF
                      </a>
                    </div>
                  ) : (
                    <img
                      src={previewDialog.fileData.startsWith("data:") ? previewDialog.fileData : `data:image/jpeg;base64,${previewDialog.fileData}`}
                      alt="Document preview"
                      className="w-full max-h-[500px] object-contain rounded-lg border border-border bg-black/30"
                    />
                  )
                ) : (
                  <div className="flex flex-col items-center gap-3 py-8 text-muted-foreground">
                    <ImageIcon className="w-12 h-12 opacity-30" />
                    <p className="text-sm">Document data not available for preview</p>
                  </div>
                )}
                <div className="flex gap-3 mt-4">
                  <Button
                    variant="outline"
                    className="flex-1 border-border text-muted-foreground hover:text-white"
                    onClick={() => setPreviewDialog(null)}
                  >
                    Close
                  </Button>
                  {previewDialog.status === "pending" && (
                    <Button
                      className="flex-1 bg-primary hover:bg-primary/90"
                      onClick={() => { setPreviewDialog(null); openReview(previewDialog); }}
                    >
                      Review This Document
                    </Button>
                  )}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Review Dialog */}
        <Dialog open={!!reviewDialog} onOpenChange={() => setReviewDialog(null)}>
          <DialogContent className="bg-card border-border text-white">
            <DialogHeader>
              <DialogTitle>Review Document</DialogTitle>
              {reviewDialog && (
                <p className="text-sm text-muted-foreground">
                  {reviewDialog.username} · {DOC_TYPE_LABELS[reviewDialog.documentType] ?? reviewDialog.documentType}
                </p>
              )}
            </DialogHeader>
            <div className="flex flex-col gap-4 pt-2">
              <div>
                <Label className="text-sm text-muted-foreground mb-2 block">Decision</Label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setReviewForm(f => ({ ...f, status: "approved" }))}
                    className={cn(
                      "rounded-xl border p-3 flex items-center gap-2 transition-all text-sm font-semibold",
                      reviewForm.status === "approved"
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                        : "border-border text-muted-foreground hover:border-emerald-500/20 hover:text-white"
                    )}
                  >
                    <CheckCircle2 className="w-4 h-4" /> Approve
                  </button>
                  <button
                    onClick={() => setReviewForm(f => ({ ...f, status: "rejected" }))}
                    className={cn(
                      "rounded-xl border p-3 flex items-center gap-2 transition-all text-sm font-semibold",
                      reviewForm.status === "rejected"
                        ? "border-red-500/40 bg-red-500/10 text-red-400"
                        : "border-border text-muted-foreground hover:border-red-500/20 hover:text-white"
                    )}
                  >
                    <XCircle className="w-4 h-4" /> Reject
                  </button>
                </div>
              </div>
              <div>
                <Label className="text-sm text-muted-foreground mb-2 block">
                  Notes {reviewForm.status === "rejected" && <span className="text-red-400">*</span>}
                  <span className="text-muted-foreground/50 font-normal ml-1">(visible to the player)</span>
                </Label>
                <Textarea
                  value={reviewForm.notes}
                  onChange={(e) => setReviewForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder={reviewForm.status === "rejected" ? "Explain why the document was rejected…" : "Optional feedback for the player…"}
                  className="bg-background border-border resize-none text-sm"
                  rows={3}
                />
              </div>
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1 border-border text-muted-foreground hover:text-white"
                  onClick={() => setReviewDialog(null)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={submitReview}
                  disabled={reviewMutation.isPending || (reviewForm.status === "rejected" && !reviewForm.notes.trim())}
                  className={cn(
                    "flex-1 font-semibold",
                    reviewForm.status === "approved"
                      ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                      : "bg-red-600 hover:bg-red-700 text-white"
                  )}
                >
                  {reviewMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : reviewForm.status === "approved" ? (
                    <><CheckCircle2 className="w-4 h-4 mr-1.5" /> Approve</>
                  ) : (
                    <><XCircle className="w-4 h-4 mr-1.5" /> Reject</>
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </AdminLayout>
    </ProtectedRoute>
  );
}
