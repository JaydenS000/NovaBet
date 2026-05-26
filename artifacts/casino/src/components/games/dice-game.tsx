import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { getGetWalletBalanceQueryKey } from "@workspace/api-client-react";
import { apiClient } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { Dices, TrendingUp, TrendingDown } from "lucide-react";

interface DiceResult {
  roll: number;
  won: boolean;
  payout: number;
  multiplier: number;
  balance: number;
}

export function DiceGame() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [betAmount, setBetAmount] = useState("1.00");
  const [target, setTarget] = useState(50);
  const [isOver, setIsOver] = useState(true);
  const [rolling, setRolling] = useState(false);
  const [result, setResult] = useState<DiceResult | null>(null);
  const [rollAnimation, setRollAnimation] = useState(false);
  const [history, setHistory] = useState<DiceResult[]>([]);

  const winChance = isOver ? (100 - target) : target;
  const houseEdge = 0.01;
  const multiplier = winChance > 0 ? (100 * (1 - houseEdge)) / winChance : 0;
  const potentialWin = (parseFloat(betAmount) || 0) * multiplier;

  const handleRoll = useCallback(async () => {
    const amount = parseFloat(betAmount);
    if (!amount || amount < 0.1) {
      toast({ title: "Invalid bet", description: "Minimum bet is $0.10", variant: "destructive" });
      return;
    }
    setRolling(true);
    setRollAnimation(true);
    setResult(null);

    try {
      const res = await apiClient.post<DiceResult>("/games/dice/play", {
        betAmount: amount,
        target,
        isOver,
      });
      const data = res.data;

      setTimeout(() => {
        setRollAnimation(false);
        setResult(data);
        setHistory((prev) => [data, ...prev].slice(0, 20));
        queryClient.invalidateQueries({ queryKey: getGetWalletBalanceQueryKey() });

        if (data.won) {
          toast({ title: `Won $${data.payout.toFixed(2)}!`, description: `Rolled ${data.roll.toFixed(2)} — ${multiplier.toFixed(2)}x` });
        } else {
          toast({ title: `Rolled ${data.roll.toFixed(2)}`, description: `Better luck next time!`, variant: "destructive" });
        }
      }, 600);
    } catch (e: any) {
      setRollAnimation(false);
      toast({ title: "Error", description: e?.response?.data?.error ?? "Could not place bet", variant: "destructive" });
    } finally {
      setTimeout(() => setRolling(false), 700);
    }
  }, [betAmount, target, isOver, multiplier, toast, queryClient]);

  const rollPos = result ? (result.roll / 100) * 100 : 50;
  const winZoneLeft = isOver ? target : 0;
  const winZoneRight = isOver ? 100 : target;

  return (
    <div className="space-y-6">
      {/* Dice roll display */}
      <div className="bg-[#0e0f17] rounded-2xl p-6 border border-white/5 space-y-6">
        {/* Result number */}
        <div className="flex items-center justify-center">
          <div className={cn(
            "w-28 h-28 rounded-2xl border-2 flex flex-col items-center justify-center transition-all duration-300",
            result?.won ? "border-emerald-500 bg-emerald-500/10 shadow-[0_0_30px_rgba(16,185,129,0.3)]" :
            result ? "border-red-500 bg-red-500/10 shadow-[0_0_30px_rgba(239,68,68,0.3)]" :
            "border-white/10 bg-white/5"
          )}>
            <span className={cn(
              "text-4xl font-black font-mono transition-all duration-300",
              rollAnimation ? "opacity-20 scale-75" : "opacity-100 scale-100",
              result?.won ? "text-emerald-400" : result ? "text-red-400" : "text-white"
            )}>
              {rollAnimation ? (Math.random() * 100).toFixed(2) :
               result ? result.roll.toFixed(2) : "—"}
            </span>
            {result && (
              <span className={cn("text-xs font-bold mt-1", result.won ? "text-emerald-400" : "text-red-400")}>
                {result.won ? `+$${result.payout.toFixed(2)}` : `-$${parseFloat(betAmount).toFixed(2)}`}
              </span>
            )}
          </div>
        </div>

        {/* Slider track */}
        <div className="space-y-2">
          <div className="relative h-10 rounded-xl overflow-hidden">
            {/* Background */}
            <div className="absolute inset-0 bg-white/5 rounded-xl" />
            {/* Loss zone */}
            <div
              className="absolute top-0 bottom-0 bg-red-500/20 transition-all duration-300"
              style={{ left: `${isOver ? 0 : target}%`, width: `${isOver ? target : 100 - target}%` }}
            />
            {/* Win zone */}
            <div
              className="absolute top-0 bottom-0 bg-emerald-500/25 transition-all duration-300"
              style={{ left: `${winZoneLeft}%`, width: `${winZoneRight - winZoneLeft}%` }}
            />
            {/* Target line */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-white/60 transition-all duration-300"
              style={{ left: `${target}%` }}
            />
            {/* Result indicator */}
            {result && (
              <div
                className={cn(
                  "absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-white transition-all duration-500",
                  result.won ? "bg-emerald-500" : "bg-red-500"
                )}
                style={{ left: `calc(${rollPos}% - 8px)` }}
              />
            )}
          </div>
          <div className="flex justify-between text-xs text-white/40 font-mono">
            <span>0</span>
            <span>25</span>
            <span>50</span>
            <span>75</span>
            <span>100</span>
          </div>
        </div>

        {/* Over/Under + Target */}
        <div className="grid grid-cols-3 gap-3">
          <button
            onClick={() => setIsOver(false)}
            className={cn(
              "flex items-center justify-center gap-2 py-3 rounded-xl border font-semibold text-sm transition-all",
              !isOver ? "bg-emerald-500/20 border-emerald-500 text-emerald-400" : "bg-white/5 border-white/10 text-white/60 hover:border-white/20"
            )}
          >
            <TrendingDown className="w-4 h-4" /> Under
          </button>
          <div className="flex flex-col items-center justify-center bg-white/5 rounded-xl border border-white/10 py-2">
            <span className="text-xs text-white/40 mb-1">Target</span>
            <span className="text-xl font-black font-mono text-white">{target}</span>
          </div>
          <button
            onClick={() => setIsOver(true)}
            className={cn(
              "flex items-center justify-center gap-2 py-3 rounded-xl border font-semibold text-sm transition-all",
              isOver ? "bg-emerald-500/20 border-emerald-500 text-emerald-400" : "bg-white/5 border-white/10 text-white/60 hover:border-white/20"
            )}
          >
            <TrendingUp className="w-4 h-4" /> Over
          </button>
        </div>

        <Slider
          value={[target]}
          onValueChange={([v]) => setTarget(v)}
          min={2}
          max={98}
          step={1}
          className="py-2"
        />
      </div>

      {/* Bet controls */}
      <div className="bg-[#0e0f17] rounded-2xl p-5 border border-white/5 space-y-4">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-xs text-white/40 mb-1">Win Chance</p>
            <p className="text-lg font-black font-mono text-white">{winChance.toFixed(2)}%</p>
          </div>
          <div>
            <p className="text-xs text-white/40 mb-1">Multiplier</p>
            <p className="text-lg font-black font-mono text-emerald-400">{multiplier.toFixed(4)}x</p>
          </div>
          <div>
            <p className="text-xs text-white/40 mb-1">Payout</p>
            <p className="text-lg font-black font-mono text-white">${potentialWin.toFixed(2)}</p>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs text-white/40 uppercase tracking-widest">Bet Amount</label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40 text-sm">$</span>
            <Input
              type="number"
              min="0.1"
              step="0.1"
              value={betAmount}
              onChange={(e) => setBetAmount(e.target.value)}
              className="pl-8 bg-white/5 border-white/10 text-white font-mono h-12 text-base"
            />
          </div>
          <div className="grid grid-cols-4 gap-2">
            {["0.10", "1.00", "5.00", "10.00"].map((a) => (
              <button
                key={a}
                onClick={() => setBetAmount(a)}
                className="text-xs py-2 rounded-lg border border-white/10 text-white/60 hover:border-emerald-500/50 hover:text-white transition-all font-mono"
              >
                ${a}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => setBetAmount((v) => String(Math.max(0.1, parseFloat(v || "0") / 2).toFixed(2)))}
              className="text-xs py-2 rounded-lg border border-white/10 text-white/60 hover:text-white transition-all"
            >½</button>
            <button
              onClick={() => setBetAmount((v) => String(Math.min(1000, parseFloat(v || "0") * 2).toFixed(2)))}
              className="text-xs py-2 rounded-lg border border-white/10 text-white/60 hover:text-white transition-all"
            >2×</button>
            <button
              onClick={() => setBetAmount("1000.00")}
              className="text-xs py-2 rounded-lg border border-white/10 text-white/60 hover:text-white transition-all"
            >Max</button>
          </div>
        </div>

        <Button
          onClick={handleRoll}
          disabled={rolling}
          className="w-full h-14 text-base font-black bg-emerald-500 hover:bg-emerald-400 text-black shadow-[0_0_30px_rgba(16,185,129,0.4)] hover:shadow-[0_0_40px_rgba(16,185,129,0.6)] transition-all rounded-xl"
        >
          <Dices className="w-5 h-5 mr-2" />
          {rolling ? "Rolling..." : "Roll Dice"}
        </Button>
      </div>

      {/* Roll history */}
      {history.length > 0 && (
        <div className="bg-[#0e0f17] rounded-2xl p-4 border border-white/5">
          <p className="text-xs text-white/40 uppercase tracking-widest mb-3">Recent Rolls</p>
          <div className="flex gap-1.5 flex-wrap">
            {history.map((h, i) => (
              <div
                key={i}
                className={cn(
                  "px-2 py-1 rounded-lg text-xs font-mono font-bold",
                  h.won ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
                )}
              >
                {h.roll.toFixed(2)}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
