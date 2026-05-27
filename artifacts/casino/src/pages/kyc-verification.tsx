import { MainLayout } from "@/components/layout/main-layout";
import { 
  UserCheck, Upload, CheckCircle2, AlertCircle, Clock, ChevronRight, 
  Loader2, FileText, Shield, RefreshCw, XCircle 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { useRef, useState, useCallback } from "react";
import { useGetKycStatus, useSubmitKycDocument, getGetKycStatusQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const docTypes = [
  { key: "government_id", label: "Government ID", hint: "Passport, national ID card, or driver's license" },
  { key: "proof_of_address", label: "Proof of Address", hint: "Utility bill or bank statement from the last 90 days" },
  { key: "selfie", label: "Selfie Verification", hint: "A clear photo of your face holding your ID document" },
] as const;

type DocType = typeof docTypes[number]["key"];

function statusBadge(status: string) {
  if (status === "approved") return <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/25 text-xs gap-1"><CheckCircle2 className="w-3 h-3" />Approved</Badge>;
  if (status === "rejected") return <Badge className="bg-red-500/15 text-red-400 border-red-500/25 text-xs gap-1"><XCircle className="w-3 h-3" />Rejected</Badge>;
  return <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/25 text-xs gap-1"><Clock className="w-3 h-3" />Pending Review</Badge>;
}

function kycStatusLabel(status: string) {
  if (status === "approved") return { label: "Verified", color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" };
  if (status === "rejected") return { label: "Action Required", color: "text-red-400", bg: "bg-red-500/10 border-red-500/20" };
  if (status === "pending") return { label: "Under Review", color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20" };
  return { label: "Not Started", color: "text-muted-foreground", bg: "bg-muted/20 border-border" };
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const acceptedDocInfo = [
  { category: "Photo ID", examples: ["Passport", "National Identity Card", "Driver's License"] },
  { category: "Proof of Address", examples: ["Utility Bill (gas, electric, water)", "Bank Statement", "Government Letter"] },
  { category: "Selfie", examples: ["Face clearly visible", "Holding your ID", "Good lighting, no filters"] },
];

const faqs = [
  { q: "Why do I need to verify my identity?", a: "KYC verification is a legal requirement for licensed gambling operators. It helps confirm your age and identity, prevent fraud, and comply with anti-money laundering regulations." },
  { q: "When is verification required?", a: "Verification is required before processing your first withdrawal. We may also request documents if our systems flag unusual activity on your account." },
  { q: "How long does verification take?", a: "Standard verification is typically completed within 24–48 hours. Enhanced verification may take up to 5 business days." },
  { q: "Is my data secure?", a: "All documents are encrypted in transit and at rest. We only use your data for compliance purposes and never share it with unauthorized third parties." },
  { q: "What if my verification is rejected?", a: "If documents are rejected, we will notify you with the reason. You can resubmit corrected documents through this page." },
];

export default function KYCVerification() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState<DocType | null>(null);
  const fileInputRefs = useRef<Record<DocType, HTMLInputElement | null>>({
    government_id: null,
    proof_of_address: null,
    selfie: null,
  });

  const { data: kycData, isLoading: kycLoading, refetch } = useGetKycStatus({
    query: { queryKey: getGetKycStatusQueryKey(), enabled: !!user }
  });

  const submitMutation = useSubmitKycDocument();

  const handleFileChange = useCallback(async (docType: DocType, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "File too large", description: "Maximum file size is 10 MB.", variant: "destructive" });
      return;
    }

    const validTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (!validTypes.includes(file.type)) {
      toast({ title: "Invalid file type", description: "Please upload a JPG, PNG, WebP, or PDF file.", variant: "destructive" });
      return;
    }

    setUploading(docType);
    try {
      const fileData = await fileToBase64(file);
      await submitMutation.mutateAsync({
        data: { documentType: docType, fileData, fileName: file.name }
      });
      toast({ title: "Document submitted", description: "Your document has been submitted for review." });
      queryClient.invalidateQueries({ queryKey: getGetKycStatusQueryKey() });
    } catch (err: any) {
      toast({ title: "Upload failed", description: err?.message || "Failed to upload document", variant: "destructive" });
    } finally {
      setUploading(null);
      if (fileInputRefs.current[docType]) fileInputRefs.current[docType]!.value = "";
    }
  }, [submitMutation, queryClient, toast]);

  const getSubmission = (docType: DocType) =>
    kycData?.submissions?.find((s) => s.documentType === docType);

  const overallStatus = kycData?.kycStatus ?? "not_started";
  const statusInfo = kycStatusLabel(overallStatus);

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-8">

        {/* Header */}
        <div className="relative rounded-2xl overflow-hidden border border-border/60 bg-card p-6 md:p-8">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent pointer-events-none" />
          <div className="relative flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <UserCheck className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">KYC Verification</h1>
                <p className="text-muted-foreground text-sm mt-0.5">Know Your Customer — Identity Verification</p>
              </div>
            </div>
            {user && kycData && (
              <div className={cn("flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-semibold", statusInfo.bg, statusInfo.color)}>
                <Shield className="w-4 h-4" />
                {statusInfo.label}
              </div>
            )}
          </div>
          <p className="relative text-muted-foreground leading-relaxed max-w-2xl mt-4 text-sm">
            To comply with regulatory requirements and protect all players, NovaBet requires identity verification before processing withdrawals above $2,000.
          </p>
          {!user && (
            <div className="mt-5">
              <Link href="/register">
                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold gap-2">
                  Create Account to Get Started
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Upload Documents — shown to logged-in users */}
        {user && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">Upload Your Documents</h2>
              <button
                onClick={() => refetch()}
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-white transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh status
              </button>
            </div>

            {kycLoading ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : (
              <div className="space-y-3">
                {docTypes.map((doc) => {
                  const submission = getSubmission(doc.key);
                  const isUploading = uploading === doc.key;

                  return (
                    <div
                      key={doc.key}
                      className={cn(
                        "border rounded-xl p-5 flex items-start gap-4 transition-all",
                        submission?.status === "approved" ? "border-emerald-500/25 bg-emerald-500/5" :
                        submission?.status === "rejected" ? "border-red-500/25 bg-red-500/5" :
                        submission ? "border-amber-500/25 bg-amber-500/5" :
                        "border-border/60 bg-card"
                      )}
                    >
                      <div className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0",
                        submission?.status === "approved" ? "bg-emerald-500/15" :
                        submission?.status === "rejected" ? "bg-red-500/15" :
                        submission ? "bg-amber-500/15" :
                        "bg-primary/10"
                      )}>
                        {submission?.status === "approved" ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                        ) : submission?.status === "rejected" ? (
                          <XCircle className="w-5 h-5 text-red-400" />
                        ) : submission ? (
                          <Clock className="w-5 h-5 text-amber-400" />
                        ) : (
                          <FileText className="w-5 h-5 text-primary" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h3 className="font-semibold text-white text-sm">{doc.label}</h3>
                          {submission && statusBadge(submission.status)}
                        </div>
                        <p className="text-xs text-muted-foreground mb-2">{doc.hint}</p>
                        {submission && (
                          <p className="text-xs text-muted-foreground/70 flex items-center gap-1.5 mb-2">
                            <FileText className="w-3 h-3" />
                            {submission.fileName}
                          </p>
                        )}
                        {submission?.status === "rejected" && submission.notes && (
                          <div className="flex items-start gap-1.5 text-xs text-red-400 bg-red-500/10 border border-red-500/15 rounded-lg px-3 py-2 mb-2">
                            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                            <span>{submission.notes}</span>
                          </div>
                        )}
                        {submission?.status !== "approved" && (
                          <>
                            <input
                              ref={(el) => { fileInputRefs.current[doc.key] = el; }}
                              type="file"
                              accept="image/jpeg,image/png,image/webp,application/pdf"
                              className="hidden"
                              onChange={(e) => handleFileChange(doc.key, e)}
                            />
                            <Button
                              size="sm"
                              variant={submission ? "outline" : "default"}
                              className={cn(
                                "h-8 text-xs gap-1.5 font-semibold",
                                submission
                                  ? "border-border text-muted-foreground hover:text-white"
                                  : "bg-primary text-primary-foreground hover:bg-primary/90"
                              )}
                              disabled={isUploading}
                              onClick={() => fileInputRefs.current[doc.key]?.click()}
                            >
                              {isUploading ? (
                                <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Uploading...</>
                              ) : (
                                <><Upload className="w-3.5 h-3.5" /> {submission ? "Replace Document" : "Upload Document"}</>
                              )}
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {overallStatus === "approved" && (
              <div className="mt-4 border border-emerald-500/20 rounded-xl bg-emerald-500/5 p-5 flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 flex-shrink-0" />
                <div>
                  <p className="font-semibold text-white">Verification Complete</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Your identity has been verified. All withdrawal limits are lifted.</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Accepted Documents */}
        <div>
          <h2 className="text-xl font-bold text-white mb-4">Accepted Documents</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {acceptedDocInfo.map((doc) => (
              <div key={doc.category} className="border border-border/60 rounded-xl bg-card p-5">
                <h3 className="font-semibold text-white mb-3 text-sm">{doc.category}</h3>
                <ul className="space-y-1.5">
                  {doc.examples.map((ex, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <ChevronRight className="w-3.5 h-3.5 text-primary/60 flex-shrink-0" />
                      {ex}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Requirements */}
        <div className="border border-amber-500/20 rounded-xl bg-amber-500/5 p-6">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle className="w-4 h-4 text-amber-400" />
            <h3 className="font-semibold text-white">Document Requirements</h3>
          </div>
          <ul className="space-y-1.5 text-sm text-muted-foreground">
            <li className="flex items-start gap-2"><div className="w-1 h-1 rounded-full bg-amber-400/60 mt-1.5 flex-shrink-0" />Documents must be clear, legible, and in full color.</li>
            <li className="flex items-start gap-2"><div className="w-1 h-1 rounded-full bg-amber-400/60 mt-1.5 flex-shrink-0" />All four corners of the document must be visible.</li>
            <li className="flex items-start gap-2"><div className="w-1 h-1 rounded-full bg-amber-400/60 mt-1.5 flex-shrink-0" />Accepted formats: JPG, PNG, WebP, or PDF. Maximum file size: 10 MB.</li>
            <li className="flex items-start gap-2"><div className="w-1 h-1 rounded-full bg-amber-400/60 mt-1.5 flex-shrink-0" />Proof of address must be dated within the last 90 days.</li>
            <li className="flex items-start gap-2"><div className="w-1 h-1 rounded-full bg-amber-400/60 mt-1.5 flex-shrink-0" />No edited, cropped, or digitally altered documents will be accepted.</li>
          </ul>
        </div>

        {/* FAQs */}
        <div>
          <h2 className="text-xl font-bold text-white mb-4">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {faqs.map((faq, i) => (
              <div key={i} className="border border-border/60 rounded-xl bg-card p-5">
                <h3 className="font-semibold text-white mb-2 text-sm">{faq.q}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground/50 pb-4">
          For KYC assistance, contact compliance@novabet.com
        </p>
      </div>
    </MainLayout>
  );
}
