import { MainLayout } from "@/components/layout/main-layout";
import { 
  useListBonuses, 
  useGetActiveBonuses, 
  useClaimBonus,
  getListBonusesQueryKey,
  getGetActiveBonusesQueryKey,
  getGetWalletBalanceQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Gift, Loader2, Zap, CheckCircle2, Clock, AlertCircle, ChevronRight, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";

const BONUS_TYPE_LABELS: Record<string, string> = {
  deposit: "Deposit Match",
  free_spin: "Free Spins",
  cashback: "Cashback",
  no_deposit: "No Deposit",
  reload: "Reload",
};

export default function Bonuses() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: availableBonuses = [], isLoading: availableLoading } = useListBonuses({
    query: { queryKey: getListBonusesQueryKey() }
  });

  const { data: activeBonuses = [], isLoading: activeLoading } = useGetActiveBonuses({
    query: { queryKey: getGetActiveBonusesQueryKey() }
  });

  const claimMutation = useClaimBonus();

  const handleClaim = async (bonusId: number) => {
    try {
      await claimMutation.mutateAsync({ id: bonusId });
      toast({ title: "Bonus Activated!", description: "Your bonus has been added. Start wagering to unlock your funds.", variant: "default" });
      queryClient.invalidateQueries({ queryKey: getGetActiveBonusesQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetWalletBalanceQueryKey() });
    } catch (e: any) {
      const msg = e?.response?.data?.error ?? e?.message ?? "Could not claim bonus";
      if (msg.includes("already") || msg.includes("409")) {
        toast({ title: "Already Active", description: "You already have this bonus active or previously claimed it.", variant: "default" });
      } else {
        toast({ title: "Failed to Claim", description: msg, variant: "destructive" });
      }
    }
  };

  return (
    <MainLayout>
      <div className="space-y-8">
        {/* Hero */}
        <div className="relative rounded-2xl overflow-hidden border border-white/[0.06] bg-gradient-to-br from-[#111318] to-[#0a0b0f]">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_30%,_rgba(20,200,100,0.1),_transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_80%,_rgba(168,85,247,0.06),_transparent_50%)]" />
          <div className="relative z-10 px-8 py-10 md:px-12">
            <div className="flex items-center gap-2 mb-4">
              <div className="flex items-center gap-1.5 bg-primary/10 border border-primary/25 rounded-full px-3 py-1">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                <span className="text-[11px] font-bold text-primary uppercase tracking-widest">Promotions</span>
              </div>
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight mb-2">
              Rewards &amp; <span className="text-primary">Bonuses</span>
            </h1>
            <p className="text-white/40 max-w-lg leading-relaxed">
              Claim deposit matches, free plays, and cashback. Every wager brings you closer to unlocking your rewards.
            </p>
          </div>
        </div>

        {/* Active Bonuses */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-primary" /> Active Bonuses
            </h2>
            {activeBonuses.length > 0 && (
              <Badge className="bg-primary/15 text-primary border-primary/20 text-xs">{activeBonuses.length}</Badge>
            )}
          </div>

          {activeLoading ? (
            <div className="flex justify-center p-10"><Loader2 className="w-7 h-7 animate-spin text-primary" /></div>
          ) : activeBonuses.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeBonuses.map(pb => {
                const progress = pb.wageringRequired > 0 ? Math.min(100, (pb.wageredAmount / pb.wageringRequired) * 100) : 100;
                const isComplete = progress >= 100;
                const remaining = Math.max(0, pb.wageringRequired - pb.wageredAmount);

                return (
                  <div key={pb.id} className={cn(
                    "rounded-xl border p-5 space-y-4 relative overflow-hidden",
                    isComplete ? "border-primary/30 bg-primary/5" : "border-border/60 bg-card"
                  )}>
                    <div className="absolute top-0 left-0 w-1 h-full rounded-l-xl bg-primary opacity-60" />
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Gift className="w-4 h-4 text-primary flex-shrink-0" />
                          <p className="font-bold text-white">{pb.bonusName}</p>
                        </div>
                        <p className="text-2xl font-black text-primary tabular-nums">${pb.amount.toFixed(2)}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Bonus amount</p>
                      </div>
                      {isComplete ? (
                        <div className="flex items-center gap-1.5 bg-primary/15 border border-primary/25 rounded-lg px-3 py-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                          <span className="text-xs font-bold text-primary">Complete</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-1.5">
                          <Clock className="w-3.5 h-3.5 text-amber-400" />
                          <span className="text-xs font-bold text-amber-400">In Progress</span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Wagering Progress</span>
                        <span className={cn("font-bold", isComplete ? "text-primary" : "text-white")}>{progress.toFixed(1)}%</span>
                      </div>
                      <Progress 
                        value={progress} 
                        className={cn("h-2", isComplete ? "[&>div]:bg-primary" : "[&>div]:bg-primary/80")}
                      />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>${pb.wageredAmount.toFixed(2)} wagered</span>
                        <span>{isComplete ? "Done!" : `$${remaining.toFixed(2)} remaining`}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border/40 bg-card/50 p-10 text-center">
              <AlertCircle className="w-8 h-8 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground font-medium">No active bonuses</p>
              <p className="text-sm text-muted-foreground/60 mt-1">Claim an offer below to get started</p>
            </div>
          )}
        </div>

        {/* Available Offers */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Gift className="w-5 h-5 text-primary" /> Available Offers
          </h2>

          {availableLoading ? (
            <div className="flex justify-center p-10"><Loader2 className="w-7 h-7 animate-spin text-primary" /></div>
          ) : availableBonuses.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {availableBonuses.map(bonus => {
                const isDeposit = bonus.type === "deposit";
                const valueLabel = isDeposit ? `${bonus.value}% Match` : `$${bonus.value}`;

                return (
                  <div key={bonus.id} className="group rounded-xl border border-border/60 bg-card overflow-hidden hover:border-primary/30 transition-all duration-200 flex flex-col">
                    {/* Card top accent */}
                    <div className="h-1 bg-gradient-to-r from-primary/80 to-primary/20" />

                    <div className="p-5 flex-1 flex flex-col gap-4">
                      {/* Icon + type */}
                      <div className="flex items-start justify-between">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/15 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                          <Gift className="w-5 h-5 text-primary" />
                        </div>
                        <Badge variant="outline" className="text-[10px] border-border text-muted-foreground uppercase tracking-wider">
                          {BONUS_TYPE_LABELS[bonus.type] ?? bonus.type}
                        </Badge>
                      </div>

                      {/* Title + description */}
                      <div>
                        <h3 className="font-bold text-white text-base mb-1">{bonus.name}</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{bonus.description}</p>
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-3 gap-2 rounded-lg bg-background/60 border border-border/40 p-3">
                        <div className="text-center">
                          <p className="text-[10px] text-muted-foreground/60 uppercase tracking-wider mb-1">Value</p>
                          <p className="text-sm font-bold text-primary">{valueLabel}</p>
                        </div>
                        <div className="text-center border-x border-border/40">
                          <p className="text-[10px] text-muted-foreground/60 uppercase tracking-wider mb-1">Wagering</p>
                          <p className="text-sm font-bold text-white">{bonus.wageringRequirement}x</p>
                        </div>
                        <div className="text-center">
                          <p className="text-[10px] text-muted-foreground/60 uppercase tracking-wider mb-1">Min Dep.</p>
                          <p className="text-sm font-bold text-white">${bonus.minDeposit.toFixed(0)}</p>
                        </div>
                      </div>

                      {/* CTA */}
                      <Button
                        className="w-full bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 hover:border-primary/40 font-bold gap-2 transition-all mt-auto"
                        onClick={() => handleClaim(bonus.id)}
                        disabled={claimMutation.isPending}
                      >
                        {claimMutation.isPending ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>Claim Offer <ChevronRight className="w-4 h-4" /></>
                        )}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border/40 bg-card/50 p-10 text-center">
              <p className="text-muted-foreground">No offers available right now. Check back soon!</p>
            </div>
          )}
        </div>

        {/* Info banner */}
        <div className="rounded-xl border border-border/40 bg-card/50 p-5 flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center flex-shrink-0">
            <AlertCircle className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white mb-1">How Wagering Works</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Bonus funds must be wagered a set number of times before they can be withdrawn. Every bet you place counts towards your wagering requirement. Withdrawals are blocked until all active wagering requirements are met.
            </p>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
