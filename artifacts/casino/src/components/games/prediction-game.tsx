import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { getGetWalletBalanceQueryKey } from "@workspace/api-client-react";
import { apiClient } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { Circle } from "lucide-react";

interface PredictionState {
  phase: "betting" | "result";
  result: "red" | "green" | null;
  roundId: number;
  timeLeft: number;
  betCount: number;
}

export function PredictionGame() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [state, setState] = useState<PredictionState>({ phase: "betting", result: null, roundId: 0, timeLeft: 10, betCount: 0 });
  const [betAmount, setBetAmount] = useState("1.00");
  const [myBet, setMyBet] = useState<{ prediction: "red" | "green"; amount: number; roundId: number } | null>(null);
  const [betLoading, setBetLoading] = useState(false);
  const [history, setHistory] = useState<{ result: "red" | "green"; roundId: number }[]>([]);
  const [showResult, setShowResult] = useState(false);

  // Poll state
  useEffect(() => {
    const poll = async () => {
      try {
        const res = await apiClient.get<PredictionState>("/games/prediction/state");
        const data = res.data;
        setState((prev) => {
          if (data.roundId !== prev.roundId && prev.roundId > 0) {
            // New round started
            setMyBet(null);
            setShowResult(false);
          }
          if (data.phase === "result" && data.result && prev.phase === "betting") {
            setShowResult(true);
            setHistory((h) => [{ result: data.result!, roundId: data.roundId }, ...h].slice(0, 20));
          }
          return data;
        });
      } catch {}
    };

    poll();
    const interval = setInterval(poll, 500);
    return () => clearInterval(interval);
  }, []);

  const handleBet = useCallback(async (prediction: "red" | "green") => {
    const amount = parseFloat(betAmount);
    if (!amount || amount < 0.1) {
      toast({ title: "Invalid bet", description: "Minimum bet is $0.10", variant: "destructive" });
      return;
    }
    if (state.phase !== "betting") {
      toast({ title: "Too late", description: "Wait for the next round", variant: "destructive" });
      return;
    }
    if (myBet) {
      toast({ title: "Already bet", description: "Wait for the next round" });
      return;
    }
    setBetLoading(true);
    try {
      const res = await apiClient.post<{ potentialPayout: number }>("/games/prediction/bet", { betAmount: amount, prediction });
      const data = res.data;
      setMyBet({ prediction, amount, roundId: state.roundId });
      queryClient.invalidateQueries({ queryKey: getGetWalletBalanceQueryKey() });
      toast({ title: `Bet placed on ${prediction.toUpperCase()}!`, description: `Potential win: $${data.potentialPayout.toFixed(2)}` });
    } catch (e: any) {
      toast({ title: "Error", description: e?.response?.data?.error ?? "Could not place bet", variant: "destructive" });
    } finally {
      setBetLoading(false);
    }
  }, [betAmount, state.phase, state.roundId, myBet, toast, queryClient]);

  const myBetWon = myBet && state.result && myBet.prediction === state.result && myBet.roundId === state.roundId;
  const myBetLost = myBet && state.result && myBet.prediction !== state.result && myBet.roundId === state.roundId;

  const timerPercent = (state.timeLeft / 10) * 100;

  return (
    <div className="space-y-5">
      {/* History */}
      <div className="flex gap-1.5 flex-wrap min-h-[28px]">
        {history.map((h) => (
          <div
            key={h.roundId}
            className={cn(
              "w-7 h-7 rounded-full border-2 flex items-center justify-center",
              h.result === "green" ? "bg-emerald-500/30 border-emerald-500" : "bg-red-500/30 border-red-500"
            )}
          >
            <div className={cn("w-3 h-3 rounded-full", h.result === "green" ? "bg-emerald-400" : "bg-red-400")} />
          </div>
        ))}
      </div>

      {/* Main display */}
      <div className="bg-[#0e0f17] rounded-2xl border border-white/5 overflow-hidden">
        {/* Timer bar */}
        <div className="h-1.5 bg-white/5">
          <div
            className={cn(
              "h-full transition-all duration-500",
              state.phase === "betting" ? "bg-emerald-500" : "bg-white/20"
            )}
            style={{ width: state.phase === "betting" ? `${timerPercent}%` : "100%" }}
          />
        </div>

        <div className="p-8 flex flex-col items-center gap-6">
          {/* Phase indicator */}
          <div className={cn(
            "px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest",
            state.phase === "betting" ? "bg-emerald-500/20 text-emerald-400" : "bg-white/10 text-white/60"
          )}>
            {state.phase === "betting" ? `Betting — ${state.timeLeft}s` : "Result"}
          </div>

          {/* Big result / waiting display */}
          <div className="relative">
            {showResult && state.result ? (
              <div className={cn(
                "w-40 h-40 rounded-full border-4 flex items-center justify-center transition-all duration-500",
                state.result === "green"
                  ? "border-emerald-500 bg-emerald-500/20 shadow-[0_0_60px_rgba(16,185,129,0.5)]"
                  : "border-red-500 bg-red-500/20 shadow-[0_0_60px_rgba(239,68,68,0.5)]"
              )}>
                <span className={cn("text-4xl font-black uppercase", state.result === "green" ? "text-emerald-400" : "text-red-400")}>
                  {state.result}
                </span>
              </div>
            ) : (
              <div className="w-40 h-40 rounded-full border-2 border-white/10 bg-white/5 flex items-center justify-center">
                {state.phase === "betting" ? (
                  <div className="text-center">
                    <p className="text-4xl font-black font-mono text-white">{state.timeLeft}</p>
                    <p className="text-xs text-white/40 mt-1">{state.betCount} bets</p>
                  </div>
                ) : (
                  <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                )}
              </div>
            )}
          </div>

          {/* My bet result */}
          {myBetWon && (
            <div className="bg-emerald-500/20 border border-emerald-500/40 rounded-xl px-6 py-3 text-center">
              <p className="text-emerald-400 font-black text-lg">You Won!</p>
              <p className="text-emerald-400/70 text-sm">+${(myBet.amount * 0.96).toFixed(2)} profit</p>
            </div>
          )}
          {myBetLost && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-6 py-3 text-center">
              <p className="text-red-400 font-black text-lg">Better luck next time</p>
              <p className="text-red-400/70 text-sm">-${myBet.amount.toFixed(2)}</p>
            </div>
          )}
          {myBet && !myBetWon && !myBetLost && state.phase === "betting" && (
            <div className={cn(
              "rounded-xl px-6 py-3 text-center border",
              myBet.prediction === "green" ? "bg-emerald-500/10 border-emerald-500/30" : "bg-red-500/10 border-red-500/30"
            )}>
              <p className={cn("font-bold", myBet.prediction === "green" ? "text-emerald-400" : "text-red-400")}>
                Bet on {myBet.prediction.toUpperCase()} — ${myBet.amount.toFixed(2)}
              </p>
              <p className="text-white/40 text-xs mt-0.5">Potential win: ${(myBet.amount * 1.96).toFixed(2)}</p>
            </div>
          )}
        </div>
      </div>

      {/* Bet controls */}
      <div className="bg-[#0e0f17] rounded-2xl p-5 border border-white/5 space-y-4">
        <div className="space-y-2">
          <label className="text-xs text-white/40 uppercase tracking-widest">Bet Amount — Payout: 1.96×</label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40 text-sm">$</span>
            <Input
              type="number"
              min="0.1"
              step="0.1"
              value={betAmount}
              onChange={(e) => setBetAmount(e.target.value)}
              disabled={!!myBet}
              className="pl-8 bg-white/5 border-white/10 text-white font-mono h-12 text-base"
            />
          </div>
          <div className="grid grid-cols-4 gap-2">
            {["0.50", "1.00", "5.00", "10.00"].map((a) => (
              <button
                key={a}
                onClick={() => setBetAmount(a)}
                disabled={!!myBet}
                className="text-xs py-2 rounded-lg border border-white/10 text-white/60 hover:text-white transition-all font-mono disabled:opacity-50"
              >
                ${a}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Button
            onClick={() => handleBet("green")}
            disabled={betLoading || !!myBet || state.phase !== "betting"}
            className={cn(
              "h-16 text-base font-black rounded-xl flex flex-col gap-0.5",
              myBet?.prediction === "green"
                ? "bg-emerald-500/30 border-2 border-emerald-500 text-emerald-400"
                : "bg-emerald-500 hover:bg-emerald-400 text-black shadow-[0_0_20px_rgba(16,185,129,0.3)] disabled:bg-white/10 disabled:text-white/30 disabled:shadow-none"
            )}
          >
            <Circle className="w-5 h-5 fill-current" />
            Green
          </Button>
          <Button
            onClick={() => handleBet("red")}
            disabled={betLoading || !!myBet || state.phase !== "betting"}
            className={cn(
              "h-16 text-base font-black rounded-xl flex flex-col gap-0.5",
              myBet?.prediction === "red"
                ? "bg-red-500/30 border-2 border-red-500 text-red-400"
                : "bg-red-500 hover:bg-red-400 text-white shadow-[0_0_20px_rgba(239,68,68,0.3)] disabled:bg-white/10 disabled:text-white/30 disabled:shadow-none"
            )}
          >
            <Circle className="w-5 h-5 fill-current" />
            Red
          </Button>
        </div>

        <p className="text-xs text-white/30 text-center">
          Win chance: ~49% each • Payout: 1.96× your bet
        </p>
      </div>
    </div>
  );
}
