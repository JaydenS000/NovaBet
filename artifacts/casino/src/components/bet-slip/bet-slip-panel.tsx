import { useState } from "react";
import { useBetSlip } from "@/lib/bet-slip";
import { usePlaceBet, listMyBets, getGetWalletBalanceQueryKey, getListWalletTransactionsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { X, Trash2, Trophy, Loader2, CheckCircle2, History, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";

type TabType = "slip" | "mybets";

const BET_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  pending: { label: "Pending", color: "text-yellow-400", bg: "bg-yellow-500/10 border-yellow-500/20" },
  won: { label: "Won", color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" },
  lost: { label: "Lost", color: "text-red-400", bg: "bg-red-500/10 border-red-500/20" },
  settled: { label: "Settled", color: "text-white/60", bg: "bg-white/5 border-white/10" },
  cancelled: { label: "Cancelled", color: "text-white/40", bg: "bg-white/5 border-white/10" },
};

function formatDate(dateStr: string) {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-GB", { month: "short", day: "numeric" }) +
      " " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return dateStr;
  }
}

interface BetSlipPanelProps {
  className?: string;
  onClose?: () => void;
}

export function BetSlipPanel({ className, onClose }: BetSlipPanelProps) {
  const { legs, stake, setStake, removeLeg, clearSlip, totalOdds, potentialWin } = useBetSlip();
  const placeBetMutation = usePlaceBet();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [submitted, setSubmitted] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>("slip");

  const { data: myBetsData, isLoading: betsLoading } = useQuery({
    queryKey: ["myBets", { limit: 30 }],
    queryFn: () => listMyBets({ limit: 30 }),
    enabled: !!user && activeTab === "mybets",
    refetchInterval: activeTab === "mybets" ? 8000 : false,
  });

  const stakeNum = parseFloat(stake) || 0;

  const handlePlaceBet = async () => {
    if (!stakeNum || stakeNum < 0.5) {
      toast({ title: "Invalid stake", description: "Minimum stake is $0.50", variant: "destructive" });
      return;
    }
    try {
      await placeBetMutation.mutateAsync({
        data: {
          stake: stakeNum,
          legs: legs.map((l) => ({ selectionId: l.selectionId, odds: l.odds })),
        },
      });
      setSubmitted(true);
      queryClient.invalidateQueries({ queryKey: getGetWalletBalanceQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListWalletTransactionsQueryKey({ limit: 50 }) });
      queryClient.invalidateQueries({ queryKey: ["myBets"] });
      toast({
        title: "Bet placed!",
        description: `${legs.length === 1 ? "Single" : "Accumulator"} @ ${totalOdds.toFixed(2)} — potential win: $${potentialWin.toFixed(2)}`,
      });
      setTimeout(() => {
        clearSlip();
        setSubmitted(false);
      }, 2000);
    } catch (e: any) {
      toast({ title: "Bet failed", description: e?.response?.data?.error ?? e?.message ?? "Could not place bet", variant: "destructive" });
    }
  };

  if (submitted) {
    return (
      <div className={cn("flex flex-col items-center justify-center gap-4 p-8 text-center", className)}>
        <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8 text-primary" />
        </div>
        <div>
          <p className="text-white font-bold text-lg">Bet Placed!</p>
          <p className="text-muted-foreground text-sm mt-1">Potential win: <span className="text-primary font-bold">${potentialWin.toFixed(2)}</span></p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col", className)}>
      {/* Header with tabs */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border flex-shrink-0">
        <div className="flex items-center gap-1 bg-white/5 rounded-lg p-0.5">
          <button
            onClick={() => setActiveTab("slip")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all",
              activeTab === "slip" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-white"
            )}
          >
            <Trophy className="w-3.5 h-3.5" />
            Bet Slip
            {legs.length > 0 && (
              <span className={cn("text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center",
                activeTab === "slip" ? "bg-black/20 text-white" : "bg-primary text-primary-foreground"
              )}>{legs.length}</span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("mybets")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all",
              activeTab === "mybets" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-white"
            )}
          >
            <History className="w-3.5 h-3.5" />
            My Bets
          </button>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === "slip" && legs.length > 0 && (
            <button onClick={clearSlip} className="text-xs text-muted-foreground hover:text-destructive transition-colors flex items-center gap-1">
              <Trash2 className="w-3.5 h-3.5" /> Clear
            </button>
          )}
          {onClose && (
            <button onClick={onClose} className="text-muted-foreground hover:text-white transition-colors ml-1">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {activeTab === "slip" ? (
        <>
          {legs.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 p-8 text-center flex-1">
              <div className="w-14 h-14 rounded-full bg-muted/30 flex items-center justify-center">
                <Trophy className="w-7 h-7 text-muted-foreground" />
              </div>
              <div>
                <p className="text-white font-medium">Your bet slip is empty</p>
                <p className="text-muted-foreground text-sm mt-1">Select odds from any event to start betting</p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto">
                {legs.map((leg) => (
                  <div key={leg.id} className="px-4 py-3 border-b border-border/50 group hover:bg-white/5 transition-colors">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-semibold truncate">{leg.selectionName}</p>
                        <p className="text-muted-foreground text-xs truncate mt-0.5">{leg.marketName}</p>
                        <p className="text-muted-foreground text-xs truncate">{leg.eventName}</p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-primary font-bold font-mono text-sm bg-primary/10 px-2 py-1 rounded">
                          {leg.odds.toFixed(2)}
                        </span>
                        <button onClick={() => removeLeg(leg.selectionId)} className="text-muted-foreground hover:text-destructive transition-colors opacity-0 group-hover:opacity-100">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-4 space-y-4 border-t border-border bg-sidebar/50 flex-shrink-0">
                {legs.length > 1 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Total odds</span>
                    <span className="text-white font-bold font-mono">{totalOdds.toFixed(2)}</span>
                  </div>
                )}
                <div className="space-y-2">
                  <label className="text-xs text-muted-foreground uppercase tracking-wider">Stake (USD)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
                    <Input type="number" min="0.5" step="0.5" value={stake} onChange={(e) => setStake(e.target.value)}
                      className="pl-7 bg-background border-border text-white font-mono h-11" />
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {["5", "10", "25", "50"].map((amount) => (
                      <button key={amount} onClick={() => setStake(amount)} className={cn(
                        "text-xs py-1.5 rounded border font-mono transition-colors",
                        stake === amount ? "border-primary bg-primary/20 text-primary" : "border-border text-muted-foreground hover:border-primary/50 hover:text-white"
                      )}>${amount}</button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between text-sm bg-background/50 rounded-lg px-3 py-2.5 border border-border">
                  <span className="text-muted-foreground">Potential win</span>
                  <span className="text-primary font-bold font-mono text-lg">${potentialWin > 0 ? potentialWin.toFixed(2) : "0.00"}</span>
                </div>
                <Button onClick={handlePlaceBet} disabled={placeBetMutation.isPending || stakeNum < 0.5}
                  className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-base shadow-[0_0_20px_rgba(59,130,246,0.3)] transition-all">
                  {placeBetMutation.isPending ? <><Loader2 className="w-5 h-5 animate-spin mr-2" />Placing bet...</> : `Place Bet — $${stakeNum.toFixed(2)}`}
                </Button>
                <p className="text-xs text-muted-foreground text-center">{legs.length === 1 ? "Single bet" : `${legs.length}-leg accumulator`}</p>
              </div>
            </>
          )}
        </>
      ) : (
        /* My Bets */
        <div className="flex-1 overflow-y-auto">
          {!user ? (
            <div className="flex flex-col items-center justify-center gap-3 p-8 text-center">
              <History className="w-10 h-10 text-muted-foreground" />
              <p className="text-white font-medium">Sign in to view your bets</p>
            </div>
          ) : betsLoading ? (
            <div className="flex justify-center p-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
          ) : !myBetsData?.bets?.length ? (
            <div className="flex flex-col items-center justify-center gap-3 p-8 text-center">
              <History className="w-10 h-10 text-muted-foreground" />
              <p className="text-white font-medium">No bets yet</p>
              <p className="text-muted-foreground text-sm">Your active and settled bets appear here</p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {myBetsData.bets.map((bet) => {
                const cfg = BET_STATUS_CONFIG[bet.status] ?? BET_STATUS_CONFIG.pending;
                return (
                  <div key={bet.id} className="px-4 py-3.5 hover:bg-white/5 transition-colors space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className={cn("text-xs font-bold px-2 py-0.5 rounded-full border", cfg.bg, cfg.color)}>{cfg.label}</span>
                        <span className="text-xs text-muted-foreground">{bet.legs.length === 1 ? "Single" : `${bet.legs.length}-Leg Acca`}</span>
                      </div>
                      <p className="text-white font-bold font-mono text-sm">${bet.stake.toFixed(2)}</p>
                    </div>
                    <div className="space-y-1.5">
                      {bet.legs.map((leg) => {
                        const legCfg = BET_STATUS_CONFIG[leg.status] ?? BET_STATUS_CONFIG.pending;
                        return (
                          <div key={leg.id} className="flex items-center justify-between gap-2 text-xs">
                            <div className="flex-1 min-w-0">
                              <p className="text-white font-medium truncate">{leg.selectionName}</p>
                              <p className="text-muted-foreground truncate">{leg.marketName} — {leg.eventName}</p>
                            </div>
                            <div className="flex items-center gap-1.5 flex-shrink-0">
                              <span className="text-white/60 font-mono">{Number(leg.odds).toFixed(2)}</span>
                              <span className={cn("font-semibold", legCfg.color)}>{legCfg.label}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-border/20">
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        {formatDate(bet.createdAt)}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-white/50 font-mono">@ {Number(bet.totalOdds).toFixed(2)}</span>
                        {bet.status === "won" && bet.actualWin != null && <span className="text-emerald-400 font-bold">Won ${bet.actualWin.toFixed(2)}</span>}
                        {bet.status === "lost" && <span className="text-red-400">Lost</span>}
                        {bet.status === "pending" && <span className="text-yellow-400">To win: ${bet.potentialWin.toFixed(2)}</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function FloatingBetSlipButton() {
  const { legs, isOpen, setIsOpen } = useBetSlip();

  if (legs.length === 0) return null;

  return (
    <button
      onClick={() => setIsOpen(!isOpen)}
      className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-primary text-primary-foreground font-bold px-5 py-3 rounded-full shadow-[0_0_30px_rgba(59,130,246,0.5)] hover:shadow-[0_0_40px_rgba(59,130,246,0.7)] transition-all hover:scale-105 active:scale-95"
    >
      <Trophy className="w-5 h-5" />
      <span>Bet Slip</span>
      <span className="bg-white/20 text-white text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center">
        {legs.length}
      </span>
    </button>
  );
}
