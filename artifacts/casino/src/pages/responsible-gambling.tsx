import { MainLayout } from "@/components/layout/main-layout";
import { Heart, Phone, Globe, AlertTriangle, ShieldCheck, Clock, TrendingDown, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

const tools = [
  {
    icon: TrendingDown,
    color: "text-primary bg-primary/10",
    title: "Deposit Limits",
    description: "Set daily, weekly, or monthly deposit limits to control how much you can add to your account.",
  },
  {
    icon: Clock,
    color: "text-blue-400 bg-blue-500/10",
    title: "Session Time Limits",
    description: "Receive alerts when you've been playing for a specified period, helping you stay in control of your time.",
  },
  {
    icon: ShieldCheck,
    color: "text-amber-400 bg-amber-500/10",
    title: "Reality Checks",
    description: "Periodic reminders of how long you've been playing and your net profit or loss for the session.",
  },
  {
    icon: UserX,
    color: "text-red-400 bg-red-500/10",
    title: "Self-Exclusion",
    description: "Temporarily or permanently exclude yourself from the platform. We'll help you take a break when you need one.",
  },
];

const warningSignals = [
  "Spending more than you can afford to lose",
  "Gambling to recover previous losses (chasing losses)",
  "Neglecting work, family, or social obligations to gamble",
  "Feeling anxious, irritable, or restless when not gambling",
  "Lying to others about your gambling habits or losses",
  "Borrowing money or selling possessions to fund gambling",
  "Failed attempts to cut back or stop gambling",
  "Using gambling as a way to escape stress or problems",
];

const helpOrganizations = [
  { name: "Gamblers Anonymous", url: "https://www.gamblersanonymous.org", description: "Free support groups and 12-step program for problem gamblers." },
  { name: "National Problem Gambling Helpline", url: "https://www.ncpgambling.org", description: "24/7 confidential helpline: 1-800-522-4700." },
  { name: "BeGambleAware", url: "https://www.begambleaware.org", description: "Information, advice, and support for problem gamblers in the UK." },
  { name: "GamCare", url: "https://www.gamcare.org.uk", description: "Free counselling and support for anyone affected by problem gambling." },
];

export default function ResponsibleGambling() {
  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Hero */}
        <div className="relative rounded-2xl overflow-hidden border border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
          <div className="relative z-10 px-6 py-10 md:px-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Heart className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">Responsible Gambling</h1>
                <p className="text-primary text-sm font-semibold">We care about your well-being</p>
              </div>
            </div>
            <p className="text-muted-foreground leading-relaxed max-w-2xl">
              Gambling should always be a fun and entertaining activity. At NovaBet, we are committed to promoting responsible gambling and providing resources to help you stay in control.
            </p>
          </div>
        </div>

        {/* Core Message */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="border border-border/60 rounded-xl bg-card p-5 text-center">
            <p className="text-3xl font-black text-primary mb-1">18+</p>
            <p className="text-sm text-muted-foreground">Minimum age to use this platform</p>
          </div>
          <div className="border border-border/60 rounded-xl bg-card p-5 text-center">
            <p className="text-3xl font-black text-white mb-1">Fun First</p>
            <p className="text-sm text-muted-foreground">Gambling is entertainment, not income</p>
          </div>
          <div className="border border-border/60 rounded-xl bg-card p-5 text-center">
            <p className="text-3xl font-black text-white mb-1">Always In Control</p>
            <p className="text-sm text-muted-foreground">You decide your own limits</p>
          </div>
        </div>

        {/* Our Tools */}
        <div>
          <h2 className="text-xl font-bold text-white mb-4">Tools to Help You Stay in Control</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {tools.map((tool) => (
              <div key={tool.title} className="border border-border/60 rounded-xl bg-card p-5 flex gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${tool.color}`}>
                  <tool.icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-1">{tool.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{tool.description}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 text-center">
            <Link href="/profile">
              <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold gap-2">
                <ShieldCheck className="w-4 h-4" />
                Manage Your Gambling Limits
              </Button>
            </Link>
          </div>
        </div>

        {/* Warning Signs */}
        <div className="border border-amber-500/20 rounded-xl bg-amber-500/5 p-6">
          <div className="flex items-center gap-3 mb-4">
            <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0" />
            <h2 className="text-xl font-bold text-white">Warning Signs of Problem Gambling</h2>
          </div>
          <p className="text-muted-foreground text-sm mb-4">
            You may have a gambling problem if you recognize any of the following patterns in yourself:
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {warningSignals.map((signal, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-400/60 flex-shrink-0 mt-1.5" />
                {signal}
              </li>
            ))}
          </ul>
        </div>

        {/* Get Help */}
        <div>
          <h2 className="text-xl font-bold text-white mb-4">Get Help — You Are Not Alone</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {helpOrganizations.map((org) => (
              <a
                key={org.name}
                href={org.url}
                target="_blank"
                rel="noopener noreferrer"
                className="border border-border/60 rounded-xl bg-card p-5 flex gap-4 hover:border-primary/30 transition-colors group"
              >
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Globe className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-white group-hover:text-primary transition-colors mb-1">{org.name}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{org.description}</p>
                </div>
              </a>
            ))}
          </div>
        </div>

        {/* Emergency Contact */}
        <div className="border border-red-500/20 rounded-xl bg-red-500/5 p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-red-500/15 flex items-center justify-center flex-shrink-0">
            <Phone className="w-6 h-6 text-red-400" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-white text-lg mb-1">Need Immediate Help?</h3>
            <p className="text-muted-foreground text-sm">
              Call the National Problem Gambling Helpline 24/7, free and confidential.
            </p>
            <p className="text-red-400 font-bold text-xl mt-1">1-800-522-4700</p>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground/50 pb-4">
          NovaBet is committed to responsible gambling. If you need assistance, contact us at support@novabet.com
        </p>
      </div>
    </MainLayout>
  );
}
