import { MainLayout } from "@/components/layout/main-layout";
import { 
  useGetVipStatus, 
  useGetVipTiers,
  getGetVipStatusQueryKey,
  getGetVipTiersQueryKey
} from "@workspace/api-client-react";
import { Progress } from "@/components/ui/progress";
import { Crown, Gem, Zap, Shield, Loader2, CheckCircle2, Lock } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function VIP() {
  const { user } = useAuth();
  
  const { data: status, isLoading: statusLoading } = useGetVipStatus({
    query: { queryKey: getGetVipStatusQueryKey(), enabled: !!user }
  });

  const { data: tiers = [], isLoading: tiersLoading } = useGetVipTiers({
    query: { queryKey: getGetVipTiersQueryKey() }
  });

  const progress = status ? 
    Math.min(100, (status.points / (status.points + status.pointsToNextTier)) * 100) : 0;

  const TIER_COLORS: Record<number, string> = {
    1: "#9ca3af",
    2: "#f59e0b",
    3: "#6366f1",
    4: "#14c864",
    5: "#3b82f6",
    6: "#a855f7",
  };

  return (
    <MainLayout>
      <div className="space-y-8">
        {/* Hero */}
        <div className="relative rounded-2xl overflow-hidden border border-white/[0.06] bg-gradient-to-br from-[#111318] to-[#0a0b0f]">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_30%,_rgba(255,215,0,0.08),_transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_80%,_rgba(59,130,246,0.05),_transparent_50%)]" />

          <div className="relative z-10 px-8 py-10 md:px-12 flex flex-col md:flex-row items-center gap-8">
            <div className="w-24 h-24 rounded-full flex items-center justify-center bg-gradient-to-br from-amber-500/20 to-amber-500/5 border-2 border-amber-500/30 shadow-[0_0_40px_rgba(255,215,0,0.15)] flex-shrink-0">
              <Crown className="w-12 h-12 text-amber-400" />
            </div>

            <div className="flex-1 text-center md:text-left">
              <div className="flex items-center gap-2 mb-3 justify-center md:justify-start">
                <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/25 rounded-full px-3 py-1">
                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-[11px] font-bold text-amber-400 uppercase tracking-widest">VIP Program</span>
                </div>
              </div>
              <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight mb-2">
                Nova <span className="text-amber-400">VIP Club</span>
              </h1>
              <p className="text-white/40 leading-relaxed max-w-md">
                Earn points on every bet. Unlock exclusive cashback, rakeback, dedicated hosts, and weekly bonuses.
              </p>
            </div>

            {!user && (
              <div className="flex-shrink-0">
                <Link href="/register">
                  <Button className="bg-amber-500 hover:bg-amber-400 text-black font-bold px-6">
                    Join VIP
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Current Status */}
        {user && (
          statusLoading ? (
            <div className="flex justify-center p-10"><Loader2 className="w-7 h-7 animate-spin text-primary" /></div>
          ) : status ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Progress card */}
              <div className="md:col-span-2 rounded-xl border border-border/60 bg-card p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Current Tier</p>
                    <p className="text-2xl font-black text-amber-400">{status.tierName}</p>
                  </div>
                  {status.nextTierName && (
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Next Tier</p>
                      <p className="text-lg font-bold text-white">{status.nextTierName}</p>
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  <Progress value={progress} className="h-3 [&>div]:bg-amber-500 [&>div]:shadow-[0_0_10px_rgba(245,158,11,0.5)]" />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span className="tabular-nums font-medium text-white">{status.points.toLocaleString()} pts</span>
                    {status.nextTierName && (
                      <span>{status.pointsToNextTier.toLocaleString()} pts to {status.nextTierName}</span>
                    )}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">Earn 1 VIP point for every $1 wagered. Points are tracked cumulatively.</p>
              </div>

              {/* Stats */}
              <div className="space-y-3">
                {[
                  { icon: Zap, label: "Cashback Rate", value: `${status.cashbackRate}%`, color: "text-primary" },
                  { icon: Gem, label: "Rakeback Rate", value: `${status.rakebackRate}%`, color: "text-blue-400" },
                  { icon: Shield, label: "Weekly Bonus", value: status.weeklyBonus ? `$${status.weeklyBonus}` : "Locked", color: "text-amber-400" },
                ].map(stat => (
                  <div key={stat.label} className="rounded-xl border border-border/60 bg-card p-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center flex-shrink-0">
                      <stat.icon className={cn("w-5 h-5", stat.color)} />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">{stat.label}</p>
                      <p className={cn("font-bold text-base", stat.color)}>{stat.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null
        )}

        {/* Tiers */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-white">Tier Benefits</h2>
          {tiersLoading ? (
            <div className="flex justify-center p-8"><Loader2 className="w-7 h-7 animate-spin text-primary" /></div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
              {tiers.map((t) => {
                const isCurrent = status?.tier === t.tier;
                const tierColor = t.color ?? TIER_COLORS[t.tier] ?? "#9ca3af";

                return (
                  <div key={t.tier} className={cn(
                    "rounded-xl border bg-card overflow-hidden transition-all duration-200 flex flex-col",
                    isCurrent
                      ? "border-amber-500/40 shadow-[0_0_20px_rgba(245,158,11,0.1)] scale-[1.02] z-10 relative"
                      : "border-border/50 hover:border-border/80"
                  )}>
                    {/* Tier color accent */}
                    <div className="h-1" style={{ background: `linear-gradient(to right, ${tierColor}cc, ${tierColor}30)` }} />
                    {isCurrent && (
                      <div className="bg-amber-500 text-black text-[9px] font-black uppercase tracking-widest text-center py-1">
                        Current Tier
                      </div>
                    )}

                    <div className="p-4 flex flex-col gap-3 flex-1">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${tierColor}20`, border: `1px solid ${tierColor}40` }}>
                          <Crown className="w-4 h-4" style={{ color: tierColor }} />
                        </div>
                        <p className="font-bold text-sm text-white">{t.name}</p>
                      </div>

                      <div className="space-y-1.5 text-xs">
                        <div className="flex justify-between text-muted-foreground">
                          <span>Min. Points</span>
                          <span className="text-white font-medium tabular-nums">{t.minPoints.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                          <span>Cashback</span>
                          <span className="font-bold" style={{ color: tierColor }}>{t.cashbackRate}%</span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                          <span>Rakeback</span>
                          <span className="font-bold" style={{ color: tierColor }}>{t.rakebackRate}%</span>
                        </div>
                      </div>

                      {t.perks && t.perks.length > 0 && (
                        <div className="space-y-1 pt-2 border-t border-border/30 mt-auto">
                          {t.perks.slice(0, 3).map((perk, i) => (
                            <div key={i} className="flex items-start gap-1.5">
                              <CheckCircle2 className="w-3 h-3 mt-0.5 flex-shrink-0" style={{ color: tierColor }} />
                              <span className="text-[11px] text-muted-foreground leading-tight">{perk}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {!user && (
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-6 flex items-center gap-4">
            <Lock className="w-8 h-8 text-amber-400 flex-shrink-0" />
            <div className="flex-1">
              <p className="font-semibold text-white mb-1">Unlock VIP Benefits</p>
              <p className="text-sm text-muted-foreground">Create a free account to start earning VIP points and unlock exclusive rewards.</p>
            </div>
            <Link href="/register">
              <Button className="bg-amber-500 hover:bg-amber-400 text-black font-bold flex-shrink-0">Join Now</Button>
            </Link>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
