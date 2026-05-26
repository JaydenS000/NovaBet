import { useState } from "react";
import { useBetSlip } from "@/lib/bet-slip";
import { usePlaceBet, getGetWalletBalanceQueryKey, getListWalletTransactionsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { X, Trash2, ChevronDown, ChevronUp, Trophy, Loader2, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface BetSlipPanelProps {
  className?: string;
  onClose?: () => void;
}

export function BetSlipPanel({ className, onClose }: BetSlipPanelProps) {
  const { legs, stake, setStake, removeLeg, clearSlip, totalOdds, potentialWin } = useBetSlip();
  const placeBetMutation = usePlaceBet();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [submitted, setSubmitted] = useState(false);

  const stakeNum = parseFloat(stake) || 0;

  const handlePlaceBet = async () => {
    if (!stakeNum || stakeNum < 0.5) {
      toast({ title: "Invalid stake", description: "Minimum stake is $0.50", variant: "destructive" });
      return;
    }
    try {
      const result = await placeBetMutation.mutateAsync({
        data: {
          stake: stakeNum,
          legs: legs.map((l) => ({ selectionId: l.selectionId, odds: l.odds })),
        },
      });
      setSubmitted(true);
      queryClient.invalidateQueries({ queryKey: getGetWalletBalanceQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListWalletTransactionsQueryKey({ limit: 50 }) });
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

  if (legs.length === 0) {
    return (
      <div className={cn("flex flex-col items-center justify-center gap-4 p-8 text-center", className)}>
        <div className="w-14 h-14 rounded-full bg-muted/30 flex items-center justify-center">
          <Trophy className="w-7 h-7 text-muted-foreground" />
        </div>
        <div>
          <p className="text-white font-medium">Your bet slip is empty</p>
          <p className="text-muted-foreground text-sm mt-1">Select odds from any event to start betting</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col", className)}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-primary" />
          <span className="font-bold text-white text-sm">Bet Slip</span>
          <span className="bg-primary text-primary-foreground text-xs font-bold px-1.5 py-0.5 rounded-full">
            {legs.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={clearSlip}
            className="text-xs text-muted-foreground hover:text-destructive transition-colors flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
          {onClose && (
            <button onClick={onClose} className="text-muted-foreground hover:text-white transition-colors">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Selections */}
      <div className="flex-1 overflow-y-auto">
        {legs.map((leg) => (
          <div
            key={leg.id}
            className="px-4 py-3 border-b border-border/50 group hover:bg-white/5 transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium truncate">{leg.selectionName}</p>
                <p className="text-muted-foreground text-xs truncate mt-0.5">{leg.marketName}</p>
                <p className="text-muted-foreground text-xs truncate">{leg.eventName}</p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <span className="text-primary font-bold font-mono text-sm bg-primary/10 px-2 py-1 rounded">
                  {leg.odds.toFixed(2)}
                </span>
                <button
                  onClick={() => removeLeg(leg.selectionId)}
                  className="text-muted-foreground hover:text-destructive transition-colors opacity-0 group-hover:opacity-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Summary + Stake */}
      <div className="p-4 space-y-4 border-t border-border bg-sidebar/50">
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
            <Input
              type="number"
              min="0.5"
              step="0.5"
              value={stake}
              onChange={(e) => setStake(e.target.value)}
              className="pl-7 bg-background border-border text-white font-mono h-11"
            />
          </div>
          {/* Quick amounts */}
          <div className="grid grid-cols-4 gap-1.5">
            {["5", "10", "25", "50"].map((amount) => (
              <button
                key={amount}
                onClick={() => setStake(amount)}
                className={cn(
                  "text-xs py-1.5 rounded border font-mono transition-colors",
                  stake === amount
                    ? "border-primary bg-primary/20 text-primary"
                    : "border-border text-muted-foreground hover:border-primary/50 hover:text-white"
                )}
              >
                ${amount}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-sm bg-background/50 rounded-lg px-3 py-2.5 border border-border">
          <span className="text-muted-foreground">Potential win</span>
          <span className="text-primary font-bold font-mono text-lg">
            ${potentialWin > 0 ? potentialWin.toFixed(2) : "0.00"}
          </span>
        </div>

        <Button
          onClick={handlePlaceBet}
          disabled={placeBetMutation.isPending || stakeNum < 0.5 || legs.length === 0}
          className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-base shadow-[0_0_20px_rgba(20,200,100,0.3)] hover:shadow-[0_0_30px_rgba(20,200,100,0.5)] transition-all"
        >
          {placeBetMutation.isPending ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              Placing bet...
            </>
          ) : (
            `Place Bet — $${stakeNum.toFixed(2)}`
          )}
        </Button>

        <p className="text-xs text-muted-foreground text-center">
          {legs.length === 1 ? "Single bet" : `${legs.length}-leg accumulator`}
        </p>
      </div>
    </div>
  );
}

export function FloatingBetSlipButton() {
  const { legs, isOpen, setIsOpen } = useBetSlip();

  if (legs.length === 0) return null;

  return (
    <button
      onClick={() => setIsOpen(!isOpen)}
      className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-primary text-primary-foreground font-bold px-5 py-3 rounded-full shadow-[0_0_30px_rgba(20,200,100,0.5)] hover:shadow-[0_0_40px_rgba(20,200,100,0.7)] transition-all hover:scale-105 active:scale-95"
    >
      <Trophy className="w-5 h-5" />
      <span>Bet Slip</span>
      <span className="bg-white/20 text-white text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center">
        {legs.length}
      </span>
      {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
    </button>
  );
}
