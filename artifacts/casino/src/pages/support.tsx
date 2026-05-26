import { MainLayout } from "@/components/layout/main-layout";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { HelpCircle, MessageSquare, Mail, Clock, ChevronRight, BookOpen, ShieldCheck, Wallet, Gamepad2, Trophy, UserCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const categories = [
  {
    icon: Wallet,
    color: "text-primary bg-primary/10",
    title: "Deposits & Withdrawals",
    description: "Payment methods, processing times, limits, and transaction issues.",
    articles: ["How to make a deposit", "Withdrawal processing times", "Payment method limits", "Failed transactions"],
  },
  {
    icon: UserCheck,
    color: "text-blue-400 bg-blue-500/10",
    title: "Account & Verification",
    description: "Account setup, KYC verification, password resets, and security.",
    articles: ["How to verify your account", "Resetting your password", "Two-factor authentication", "Closing your account"],
  },
  {
    icon: Gamepad2,
    color: "text-purple-400 bg-purple-500/10",
    title: "Games & Betting",
    description: "How games work, game rules, provably fair, and betting guides.",
    articles: ["How Crash works", "Dice game guide", "Sportsbook betting guide", "Understanding odds"],
  },
  {
    icon: Trophy,
    color: "text-amber-400 bg-amber-500/10",
    title: "Bonuses & Promotions",
    description: "Bonus terms, wagering requirements, and promotional offers.",
    articles: ["Welcome bonus terms", "How wagering works", "Claiming daily missions", "VIP program guide"],
  },
  {
    icon: ShieldCheck,
    color: "text-emerald-400 bg-emerald-500/10",
    title: "Responsible Gambling",
    description: "Self-exclusion, deposit limits, and problem gambling resources.",
    articles: ["Setting deposit limits", "How to self-exclude", "Taking a break", "Finding help"],
  },
  {
    icon: BookOpen,
    color: "text-rose-400 bg-rose-500/10",
    title: "Technical Issues",
    description: "Connection problems, browser compatibility, and bug reports.",
    articles: ["Game not loading", "Browser requirements", "Clearing your cache", "Reporting a bug"],
  },
];

const faqs = [
  {
    q: "How long do withdrawals take?",
    a: "Cryptocurrency withdrawals are processed within 1–2 hours. Bank transfers typically take 2–5 business days depending on your bank and location.",
  },
  {
    q: "Why is my account restricted?",
    a: "Account restrictions may be applied for incomplete KYC verification, suspicious activity, or at your own request. Contact support for details specific to your account.",
  },
  {
    q: "How do I claim a bonus?",
    a: "Navigate to the Bonuses page and click 'Claim' on any available offer. Some bonuses require a qualifying deposit. Terms and wagering requirements are displayed on each bonus card.",
  },
  {
    q: "What is provably fair?",
    a: "Provably fair is a cryptographic method that lets you independently verify that each game outcome was random and not manipulated. See our Provably Fair page for full details.",
  },
  {
    q: "Can I change my username?",
    a: "Yes, you can change your username once per month from your Profile page. Note that your unique account ID remains the same regardless of username changes.",
  },
  {
    q: "What happens if I forget my password?",
    a: "Click 'Forgot Password' on the login page and enter your registered email address. You'll receive a reset link within a few minutes.",
  },
];

export default function Support() {
  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Hero */}
        <div className="relative rounded-2xl overflow-hidden border border-border/60 bg-gradient-to-br from-[#111318] to-[#0a0b0f]">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_60%_20%,_rgba(20,200,100,0.07),_transparent_60%)]" />
          <div className="relative z-10 px-6 py-10 md:px-12">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <HelpCircle className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">Help Center</h1>
                <p className="text-muted-foreground text-sm mt-0.5">Find answers to your questions</p>
              </div>
            </div>
            <p className="text-muted-foreground leading-relaxed max-w-2xl mb-6">
              Browse our help articles or contact our support team directly. We're available 24/7 to assist you.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <a href="mailto:support@novabet.com">
                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold gap-2">
                  <Mail className="w-4 h-4" />
                  Email Support
                </Button>
              </a>
              <Link href="/contact">
                <Button variant="outline" className="border-border text-white hover:bg-white/5 gap-2">
                  <MessageSquare className="w-4 h-4" />
                  Contact Us
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Response Time Banner */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 border border-border/60 rounded-xl bg-card p-4 flex items-center gap-3">
            <Clock className="w-5 h-5 text-primary flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-white">Email Support</p>
              <p className="text-xs text-muted-foreground">Average response: under 2 hours</p>
            </div>
          </div>
          <div className="flex-1 border border-border/60 rounded-xl bg-card p-4 flex items-center gap-3">
            <MessageSquare className="w-5 h-5 text-primary flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-white">Live Chat</p>
              <p className="text-xs text-muted-foreground">Available 24/7 in the chat panel</p>
            </div>
          </div>
          <div className="flex-1 border border-border/60 rounded-xl bg-card p-4 flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-primary flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-white">Compliance Issues</p>
              <p className="text-xs text-muted-foreground">compliance@novabet.com</p>
            </div>
          </div>
        </div>

        {/* Help Categories */}
        <div>
          <h2 className="text-xl font-bold text-white mb-4">Browse by Category</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat) => (
              <div key={cat.title} className="border border-border/60 rounded-xl bg-card p-5 flex flex-col gap-4 hover:border-border transition-colors">
                <div className="flex items-center gap-3">
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", cat.color)}>
                    <cat.icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-white text-sm">{cat.title}</h3>
                </div>
                <p className="text-muted-foreground text-xs leading-relaxed">{cat.description}</p>
                <ul className="space-y-1.5 mt-auto">
                  {cat.articles.map((article, i) => (
                    <li key={i} className="flex items-center gap-2 text-xs text-muted-foreground hover:text-primary cursor-pointer transition-colors">
                      <ChevronRight className="w-3 h-3 text-primary/50 flex-shrink-0" />
                      {article}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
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

        {/* Still Need Help */}
        <div className="border border-primary/20 rounded-xl bg-primary/5 p-6 text-center">
          <h3 className="text-xl font-bold text-white mb-2">Still need help?</h3>
          <p className="text-muted-foreground text-sm mb-5 max-w-md mx-auto">
            Our support team is available around the clock. Reach out and we'll get back to you as quickly as possible.
          </p>
          <a href="mailto:support@novabet.com">
            <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold gap-2">
              <Mail className="w-4 h-4" />
              Contact Support
            </Button>
          </a>
        </div>
      </div>
    </MainLayout>
  );
}
