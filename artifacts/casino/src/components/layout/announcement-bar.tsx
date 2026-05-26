import { useState, useEffect } from "react";
import { X, Megaphone, Gift, Zap, Trophy, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "wouter";

interface Announcement {
  id: string;
  type: "promo" | "bonus" | "maintenance" | "win" | "info";
  message: string;
  cta?: { label: string; href: string };
  dismissible?: boolean;
}

const DEFAULT_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "welcome-bonus",
    type: "bonus",
    message: "🎁 Welcome Bonus: Get 100% match up to $500 on your first deposit!",
    cta: { label: "Claim Now", href: "/bonuses" },
    dismissible: true,
  },
  {
    id: "nova-originals",
    type: "promo",
    message: "⚡ Nova Originals are LIVE — Play Dice, Mines, Crash & Prediction with 1% house edge",
    cta: { label: "Play Now", href: "/" },
    dismissible: true,
  },
  {
    id: "vip-promo",
    type: "info",
    message: "👑 VIP Club: Earn points on every bet and unlock exclusive cashback & rakeback rewards",
    cta: { label: "View Tiers", href: "/vip" },
    dismissible: true,
  },
];

const TYPE_STYLES: Record<string, { bg: string; text: string; icon: React.ComponentType<{ className?: string }> }> = {
  promo: { bg: "bg-emerald-500/10 border-emerald-500/20", text: "text-emerald-300", icon: Zap },
  bonus: { bg: "bg-amber-500/10 border-amber-500/20", text: "text-amber-300", icon: Gift },
  maintenance: { bg: "bg-red-500/10 border-red-500/20", text: "text-red-300", icon: AlertTriangle },
  win: { bg: "bg-primary/10 border-primary/20", text: "text-primary", icon: Trophy },
  info: { bg: "bg-blue-500/10 border-blue-500/20", text: "text-blue-300", icon: Megaphone },
};

const DISMISSED_KEY = "novabet_dismissed_announcements";

export function AnnouncementBar({ announcements = DEFAULT_ANNOUNCEMENTS }: { announcements?: Announcement[] }) {
  const [dismissed, setDismissed] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem(DISMISSED_KEY);
      return new Set(stored ? JSON.parse(stored) : []);
    } catch {
      return new Set();
    }
  });
  const [currentIndex, setCurrentIndex] = useState(0);

  const visible = announcements.filter(a => !dismissed.has(a.id));

  useEffect(() => {
    if (visible.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex(i => (i + 1) % visible.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [visible.length]);

  if (visible.length === 0) return null;

  const current = visible[currentIndex % visible.length];
  const style = TYPE_STYLES[current.type] ?? TYPE_STYLES.info;
  const Icon = style.icon;

  const dismiss = (id: string) => {
    setDismissed(prev => {
      const next = new Set(prev);
      next.add(id);
      try { localStorage.setItem(DISMISSED_KEY, JSON.stringify([...next])); } catch {}
      return next;
    });
    setCurrentIndex(0);
  };

  return (
    <div className={cn(
      "w-full border-b flex items-center justify-between gap-3 px-4 py-2 text-xs font-medium transition-colors",
      style.bg, "border-white/5"
    )}>
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <Icon className={cn("w-3.5 h-3.5 flex-shrink-0", style.text)} />
        <span className={cn("truncate", style.text)}>{current.message}</span>
        {current.cta && (
          <Link href={current.cta.href}>
            <span className={cn("flex-shrink-0 underline underline-offset-2 hover:opacity-80 cursor-pointer transition-opacity font-semibold", style.text)}>
              {current.cta.label} →
            </span>
          </Link>
        )}
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {visible.length > 1 && (
          <div className="flex items-center gap-1">
            {visible.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentIndex(i)}
                className={cn("w-1.5 h-1.5 rounded-full transition-all", i === currentIndex % visible.length ? "bg-white/60" : "bg-white/20")}
              />
            ))}
          </div>
        )}
        {current.dismissible && (
          <button onClick={() => dismiss(current.id)} className="text-white/40 hover:text-white/70 transition-colors p-0.5">
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
