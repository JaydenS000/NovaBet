import { MainLayout } from "@/components/layout/main-layout";
import { UserCheck, Upload, Clock, CheckCircle2, AlertCircle, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { cn } from "@/lib/utils";

const steps = [
  {
    number: "01",
    title: "Create Your Account",
    description: "Register with a valid email address and set a secure password.",
    status: "completed",
  },
  {
    number: "02",
    title: "Verify Your Identity",
    description: "Submit a government-issued photo ID — passport, national ID, or driver's license.",
    status: "active",
  },
  {
    number: "03",
    title: "Proof of Address",
    description: "Provide a document confirming your address, such as a utility bill or bank statement dated within the last 3 months.",
    status: "pending",
  },
  {
    number: "04",
    title: "Verification Review",
    description: "Our compliance team reviews your documents within 24–48 hours.",
    status: "pending",
  },
  {
    number: "05",
    title: "Full Access Granted",
    description: "Once verified, all withdrawal limits are lifted and your account is fully activated.",
    status: "pending",
  },
];

const acceptedDocuments = [
  { category: "Photo ID", examples: ["Passport", "National Identity Card", "Driver's License"] },
  { category: "Proof of Address", examples: ["Utility Bill (gas, electric, water)", "Bank Statement", "Government Letter", "Council Tax Bill"] },
  { category: "Source of Funds (if required)", examples: ["Recent Pay Slips", "Bank Statements", "Tax Returns", "Business Registration Documents"] },
];

const faqs = [
  {
    q: "Why do I need to verify my identity?",
    a: "KYC verification is a legal requirement for licensed gambling operators. It helps us confirm your age and identity, prevent fraud, and comply with anti-money laundering regulations.",
  },
  {
    q: "When is verification required?",
    a: "Verification is required before processing your first withdrawal. We may also request documents at any time if our systems flag unusual activity on your account.",
  },
  {
    q: "How long does verification take?",
    a: "Standard verification is typically completed within 24–48 hours. Enhanced verification may take up to 5 business days.",
  },
  {
    q: "Is my data secure?",
    a: "All documents are encrypted in transit and at rest. We only use your data for compliance purposes and never share it with unauthorized third parties.",
  },
  {
    q: "What if my verification is rejected?",
    a: "If your documents are rejected, we will notify you by email with the reason. You can resubmit corrected documents through your profile page.",
  },
];

export default function KYCVerification() {
  const { user } = useAuth();

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="relative rounded-2xl overflow-hidden border border-border/60 bg-card p-6 md:p-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
              <UserCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">KYC Verification</h1>
              <p className="text-muted-foreground text-sm mt-0.5">Know Your Customer — Identity Verification</p>
            </div>
          </div>
          <p className="text-muted-foreground leading-relaxed max-w-2xl">
            To comply with regulatory requirements and ensure the security of all players, NovaBet requires identity verification before processing withdrawals.
          </p>

          {user && (
            <div className="mt-5 flex flex-col sm:flex-row gap-3">
              <Link href="/profile">
                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold gap-2">
                  <Upload className="w-4 h-4" />
                  Submit Verification Documents
                </Button>
              </Link>
            </div>
          )}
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

        {/* Verification Steps */}
        <div>
          <h2 className="text-xl font-bold text-white mb-4">Verification Process</h2>
          <div className="space-y-3">
            {steps.map((step, i) => (
              <div
                key={i}
                className={cn(
                  "border rounded-xl p-5 flex items-start gap-4",
                  step.status === "completed" ? "border-primary/30 bg-primary/5" :
                  step.status === "active" ? "border-blue-500/30 bg-blue-500/5" :
                  "border-border/60 bg-card"
                )}
              >
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-sm font-black",
                  step.status === "completed" ? "bg-primary/20 text-primary" :
                  step.status === "active" ? "bg-blue-500/20 text-blue-400" :
                  "bg-muted text-muted-foreground"
                )}>
                  {step.status === "completed" ? <CheckCircle2 className="w-5 h-5" /> : step.number}
                </div>
                <div>
                  <h3 className={cn(
                    "font-semibold mb-1",
                    step.status === "completed" ? "text-primary" :
                    step.status === "active" ? "text-white" :
                    "text-muted-foreground"
                  )}>{step.title}</h3>
                  <p className="text-sm text-muted-foreground">{step.description}</p>
                </div>
                {step.status === "active" && (
                  <div className="ml-auto flex-shrink-0">
                    <span className="flex items-center gap-1.5 text-xs text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded-full px-2.5 py-1 font-semibold">
                      <Clock className="w-3 h-3" />
                      Required
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Accepted Documents */}
        <div>
          <h2 className="text-xl font-bold text-white mb-4">Accepted Documents</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {acceptedDocuments.map((doc) => (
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

        {/* Document Requirements */}
        <div className="border border-amber-500/20 rounded-xl bg-amber-500/5 p-6">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle className="w-4 h-4 text-amber-400" />
            <h3 className="font-semibold text-white">Document Requirements</h3>
          </div>
          <ul className="space-y-1.5 text-sm text-muted-foreground">
            <li className="flex items-start gap-2"><div className="w-1 h-1 rounded-full bg-amber-400/60 mt-1.5 flex-shrink-0" />Documents must be clear, legible, and in full color.</li>
            <li className="flex items-start gap-2"><div className="w-1 h-1 rounded-full bg-amber-400/60 mt-1.5 flex-shrink-0" />All four corners of the document must be visible.</li>
            <li className="flex items-start gap-2"><div className="w-1 h-1 rounded-full bg-amber-400/60 mt-1.5 flex-shrink-0" />Accepted formats: JPG, PNG, or PDF. Maximum file size: 10 MB.</li>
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
