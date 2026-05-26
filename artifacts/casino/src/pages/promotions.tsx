import { MainLayout } from "@/components/layout/main-layout";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Gift, Zap, Crown, Target, ArrowRight, Star, Clock, Percent, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const promos = [
  {
    id: 1,
    badge: "Welcome Offer",
    badgeColor: "bg-primary/15 text-primary border-primary/30",
    icon: Zap,
    iconBg: "bg-primary/10 text-primary",
    title: "100% Welcome Bonus",
    description: "Double your first deposit up to $500. Get started with more funds and explore everything NovaBet has to offer.",
    reward: "Up to $500",
    rewardLabel: "Match Bonus",
    cta: "Claim Now",
    ctaHref: "/bonuses",
    ctaStyle: "bg-primary hover:bg-primary/90 text-primary-foreground",
    highlight: true,
    details: ["100% match on first deposit", "Minimum deposit: $20", "30x wagering requirement", "Valid for 30 days"],
  },
  {
    id: 2,
    badge: "Daily Reload",
    badgeColor: "bg-blue-500/15 text-blue-400 border-blue-500/30",
    icon: Clock,
    iconBg: "bg-blue-500/10 text-blue-400",
    title: "Daily Reload Bonus",
    description: "Come back every day for a reload bonus on your deposits. The more you play, the better the rewards.",
    reward: "Up to 25%",
    rewardLabel: "Daily Reload",
    cta: "Learn More",
    ctaHref: "/bonuses",
    ctaStyle: "bg-blue-600 hover:bg-blue-500 text-white",
    highlight: false,
    details: ["25% reload on daily deposits", "Minimum deposit: $10", "15x wagering requirement", "Credited instantly"],
  },
  {
    id: 3,
    badge: "VIP Exclusive",
    badgeColor: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    icon: Crown,
    iconBg: "bg-amber-500/10 text-amber-400",
    title: "VIP Cashback Program",
    description: "Earn weekly cashback on your net losses. VIP members receive up to 15% cashback, paid directly to your account every Monday.",
    reward: "Up to 15%",
    rewardLabel: "Weekly Cashback",
    cta: "Join VIP",
    ctaHref: "/vip",
    ctaStyle: "bg-amber-600 hover:bg-amber-500 text-white",
    highlight: false,
    details: ["Weekly cashback on net losses", "Tiered from 5% to 15%", "No wagering on cashback", "Paid every Monday"],
  },
  {
    id: 4,
    badge: "Missions",
    badgeColor: "bg-purple-500/15 text-purple-400 border-purple-500/30",
    icon: Target,
    iconBg: "bg-purple-500/10 text-purple-400",
    title: "Daily Mission Rewards",
    description: "Complete daily missions to earn bonus credits, VIP points, and exclusive prizes. New missions reset every 24 hours.",
    reward: "Daily Prizes",
    rewardLabel: "Mission Rewards",
    cta: "View Missions",
    ctaHref: "/missions",
    ctaStyle: "bg-purple-600 hover:bg-purple-500 text-white",
    highlight: false,
    details: ["New missions every 24 hours", "Earn bonus balance & VIP XP", "Real-time progress tracking", "Unlimited daily attempts"],
  },
  {
    id: 5,
    badge: "Referral",
    badgeColor: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    icon: Users,
    iconBg: "bg-emerald-500/10 text-emerald-400",
    title: "Refer a Friend",
    description: "Invite your friends to NovaBet and earn $25 in bonus credits for every friend who makes their first deposit.",
    reward: "$25 Per Friend",
    rewardLabel: "Referral Bonus",
    cta: "Invite Friends",
    ctaHref: "/profile",
    ctaStyle: "bg-emerald-600 hover:bg-emerald-500 text-white",
    highlight: false,
    details: ["$25 per qualifying referral", "Friend must deposit $50+", "No limit on referrals", "Credited within 24 hours"],
  },
  {
    id: 6,
    badge: "Leaderboard",
    badgeColor: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    icon: Star,
    iconBg: "bg-rose-500/10 text-rose-400",
    title: "Weekly Race",
    description: "Compete in our weekly wagering race and claim your share of the $10,000 prize pool. Top 100 players win prizes.",
    reward: "$10,000 Pool",
    rewardLabel: "Weekly Prize",
    cta: "View Leaderboard",
    ctaHref: "/leaderboard",
    ctaStyle: "bg-rose-600 hover:bg-rose-500 text-white",
    highlight: false,
    details: ["$10,000 weekly prize pool", "Top 100 players win", "Based on total wager volume", "Prizes credited every Monday"],
  },
];

export default function Promotions() {
  return (
    <MainLayout>
      <div className="space-y-8 max-w-6xl mx-auto">
        {/* Hero */}
        <div className="relative rounded-2xl overflow-hidden border border-white/[0.06] bg-gradient-to-br from-[#111318] to-[#0a0b0f]">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_30%,_rgba(59,130,246,0.1),_transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_80%,_rgba(168,85,247,0.06),_transparent_50%)]" />
          <div className="relative z-10 px-6 py-10 md:px-12 md:py-14">
            <div className="flex items-center gap-2 mb-4">
              <div className="flex items-center gap-1.5 bg-primary/10 border border-primary/25 rounded-full px-3 py-1">
                <Gift className="w-3.5 h-3.5 text-primary" />
                <span className="text-[11px] font-bold text-primary uppercase tracking-widest">Promotions</span>
              </div>
            </div>
            <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight mb-3">
              Exclusive <span className="text-primary">Bonuses & Offers</span>
            </h1>
            <p className="text-muted-foreground text-base md:text-lg max-w-2xl leading-relaxed">
              Boost your bankroll with our range of promotions — from welcome bonuses to VIP cashback and weekly races.
            </p>
          </div>
        </div>

        {/* Promo Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {promos.map((promo) => (
            <div
              key={promo.id}
              className={cn(
                "relative rounded-xl border bg-card overflow-hidden flex flex-col transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5",
                promo.highlight
                  ? "border-primary/30 shadow-[0_0_30px_rgba(59,130,246,0.08)] md:col-span-2 lg:col-span-1"
                  : "border-border/60 hover:border-border"
              )}
            >
              {promo.highlight && (
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(59,130,246,0.05),_transparent_60%)] pointer-events-none" />
              )}
              <div className="relative p-5 flex flex-col gap-4 flex-1">
                <div className="flex items-start justify-between">
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", promo.iconBg)}>
                    <promo.icon className="w-5 h-5" />
                  </div>
                  <Badge variant="outline" className={cn("text-xs font-semibold", promo.badgeColor)}>
                    {promo.badge}
                  </Badge>
                </div>

                <div className="flex-1">
                  <h3 className="text-white font-bold text-lg mb-1.5">{promo.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{promo.description}</p>
                </div>

                <div className="bg-background/60 border border-border/60 rounded-xl p-3.5 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">{promo.rewardLabel}</p>
                    <p className="text-xl font-black text-white">{promo.reward}</p>
                  </div>
                  <Percent className="w-8 h-8 text-muted-foreground/30" />
                </div>

                <ul className="space-y-1">
                  {promo.details.map((detail, i) => (
                    <li key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                      <div className="w-1 h-1 rounded-full bg-primary/60 flex-shrink-0" />
                      {detail}
                    </li>
                  ))}
                </ul>

                <Link href={promo.ctaHref}>
                  <Button className={cn("w-full font-bold gap-2", promo.ctaStyle)}>
                    {promo.cta}
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Terms notice */}
        <p className="text-center text-xs text-muted-foreground/60 pb-4">
          All promotions are subject to our{" "}
          <Link href="/bonus-terms" className="text-primary hover:underline">Bonus Terms & Conditions</Link>.
          {" "}Must be 18+ to participate. Please gamble responsibly.{" "}
          <Link href="/responsible-gambling" className="text-primary hover:underline">Learn more</Link>.
        </p>
      </div>
    </MainLayout>
  );
}
