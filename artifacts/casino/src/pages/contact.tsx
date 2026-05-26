import { MainLayout } from "@/components/layout/main-layout";
import { Mail, MessageSquare, ShieldCheck, Clock, Send, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const contactOptions = [
  {
    icon: MessageSquare,
    color: "text-primary bg-primary/10",
    title: "Live Chat",
    description: "Available 24/7 for immediate assistance. Click the chat icon in the header.",
    action: "Open Chat",
    actionType: "chat",
  },
  {
    icon: Mail,
    color: "text-blue-400 bg-blue-500/10",
    title: "Email Support",
    description: "For detailed inquiries. We respond within 2 hours on average.",
    action: "support@novabet.com",
    actionType: "email",
    href: "mailto:support@novabet.com",
  },
  {
    icon: ShieldCheck,
    color: "text-red-400 bg-red-500/10",
    title: "Compliance & AML",
    description: "For KYC verification, AML inquiries, and compliance-related matters.",
    action: "compliance@novabet.com",
    actionType: "email",
    href: "mailto:compliance@novabet.com",
  },
  {
    icon: ShieldCheck,
    color: "text-purple-400 bg-purple-500/10",
    title: "Privacy Inquiries",
    description: "For data subject requests and privacy-related concerns.",
    action: "privacy@novabet.com",
    actionType: "email",
    href: "mailto:privacy@novabet.com",
  },
];

const subjects = [
  "Account Issue",
  "Payment / Withdrawal",
  "Bonus Inquiry",
  "Technical Problem",
  "KYC Verification",
  "Responsible Gambling",
  "General Question",
  "Other",
];

export default function Contact() {
  const { toast } = useToast();
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) return;

    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 1200));
    setSubmitting(false);
    toast({
      title: "Message Sent",
      description: "Thank you for reaching out. Our support team will respond within 2 hours.",
    });
    setForm({ name: "", email: "", subject: "", message: "" });
  };

  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="border border-border/60 rounded-2xl bg-card p-6 md:p-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Mail className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">Contact Us</h1>
              <p className="text-muted-foreground text-sm mt-0.5">We're here to help — 24/7 support</p>
            </div>
          </div>
          <p className="text-muted-foreground leading-relaxed">
            Choose the best way to reach us below, or submit a support request directly through this form. Our team is available around the clock.
          </p>
        </div>

        {/* Response Time */}
        <div className="flex items-center gap-3 border border-primary/20 rounded-xl bg-primary/5 px-5 py-3.5">
          <Clock className="w-4 h-4 text-primary flex-shrink-0" />
          <p className="text-sm text-muted-foreground">
            <span className="text-white font-semibold">Average response time: under 2 hours.</span>{" "}
            For urgent matters, use Live Chat for an immediate response.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Contact Options */}
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-white">Get in Touch</h2>
            <div className="space-y-3">
              {contactOptions.map((option) => (
                <div key={option.title} className="border border-border/60 rounded-xl bg-card p-5 flex items-start gap-4">
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0", option.color)}>
                    <option.icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-white mb-1 text-sm">{option.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed mb-2">{option.description}</p>
                    {option.href ? (
                      <a href={option.href} className="text-primary text-sm font-semibold hover:underline">
                        {option.action}
                      </a>
                    ) : (
                      <span className="text-primary text-sm font-semibold">{option.action}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="border border-border/60 rounded-xl bg-card p-5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                <MapPin className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <h3 className="font-semibold text-white mb-1 text-sm">Registered Office</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  NovaBet Ltd.<br />
                  Registered & Licensed Online Gaming Operator<br />
                  All services provided under applicable gaming license.
                </p>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div>
            <h2 className="text-xl font-bold text-white mb-4">Send a Message</h2>
            <div className="border border-border/60 rounded-xl bg-card p-5">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-muted-foreground text-xs font-semibold uppercase tracking-wide">Full Name</Label>
                    <Input
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Your name"
                      className="bg-background border-border"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-muted-foreground text-xs font-semibold uppercase tracking-wide">Email Address</Label>
                    <Input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="your@email.com"
                      className="bg-background border-border"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-muted-foreground text-xs font-semibold uppercase tracking-wide">Subject</Label>
                  <select
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    className="w-full h-10 rounded-md border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="">Select a subject...</option>
                    {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-muted-foreground text-xs font-semibold uppercase tracking-wide">Message</Label>
                  <textarea
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Please describe your issue or question in detail..."
                    rows={5}
                    required
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold gap-2"
                  disabled={submitting}
                >
                  {submitting ? (
                    <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  {submitting ? "Sending..." : "Send Message"}
                </Button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
