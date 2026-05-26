import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { getGetWalletBalanceQueryKey } from "@workspace/api-client-react";
import { apiClient } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { TrendingUp, Users } from "lucide-react";

interface CrashState {
  phase: "betting" | "flying" | "crashed";
  multiplier: number;
  crashPoint?: number;
  timeLeft: number;
  roundId: number;
  bets: Array<{ username: string; amount: number; cashedOut: number | null }>;
}

export function CrashGame() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);
  const pointsRef = useRef<{ x: number; y: number }[]>([]);

  const [state, setState] = useState<CrashState>({ phase: "betting", multiplier: 1, timeLeft: 12, roundId: 0, bets: [] });
  const [betAmount, setBetAmount] = useState("1.00");
  const [autoCashout, setAutoCashout] = useState("");
  const [hasBet, setHasBet] = useState(false);
  const [cashedOut, setCashedOut] = useState<number | null>(null);
  const [betLoading, setBetLoading] = useState(false);
  const [lastRoundId, setLastRoundId] = useState(0);
  const [multiplierHistory, setMultiplierHistory] = useState<{ value: number; id: number }[]>([]);

  // Poll game state
  useEffect(() => {
    const poll = async () => {
      try {
        const res = await apiClient.get<CrashState>("/games/crash/state");
        const data = res.data;
        setState((prev) => {
          if (data.roundId !== prev.roundId) {
            // New round
            pointsRef.current = [];
            setHasBet(false);
            setCashedOut(null);
            setLastRoundId((p) => {
              if (prev.roundId > 0 && prev.phase !== "betting") {
                setMultiplierHistory((h) => [
                  { value: prev.multiplier, id: prev.roundId },
                  ...h,
                ].slice(0, 15));
              }
              return p;
            });
          }
          return data;
        });
      } catch {}
    };

    poll();
    const interval = setInterval(poll, 300);
    return () => clearInterval(interval);
  }, []);

  // Canvas animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const animate = () => {
      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      if (state.phase === "flying") {
        // Add current point
        const progress = Math.min(1, (state.multiplier - 1) / 9);
        const x = progress * W * 0.9 + 20;
        const y = H - 20 - progress * (H - 40);
        pointsRef.current.push({ x, y });
        if (pointsRef.current.length > 200) pointsRef.current.shift();

        if (pointsRef.current.length > 1) {
          // Gradient line
          const gradient = ctx.createLinearGradient(0, H, W, 0);
          gradient.addColorStop(0, "rgba(16,185,129,0.8)");
          gradient.addColorStop(1, "rgba(16,185,129,1)");

          ctx.beginPath();
          ctx.moveTo(pointsRef.current[0].x, pointsRef.current[0].y);
          for (let i = 1; i < pointsRef.current.length; i++) {
            ctx.lineTo(pointsRef.current[i].x, pointsRef.current[i].y);
          }
          ctx.strokeStyle = gradient;
          ctx.lineWidth = 3;
          ctx.lineJoin = "round";
          ctx.lineCap = "round";
          ctx.stroke();

          // Fill under line
          ctx.beginPath();
          ctx.moveTo(20, H - 20);
          for (const pt of pointsRef.current) ctx.lineTo(pt.x, pt.y);
          ctx.lineTo(pointsRef.current[pointsRef.current.length - 1].x, H - 20);
          ctx.closePath();
          ctx.fillStyle = "rgba(16,185,129,0.08)";
          ctx.fill();

          // Dot at tip
          const last = pointsRef.current[pointsRef.current.length - 1];
          ctx.beginPath();
          ctx.arc(last.x, last.y, 5, 0, Math.PI * 2);
          ctx.fillStyle = "#10b981";
          ctx.fill();
          ctx.beginPath();
          ctx.arc(last.x, last.y, 9, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(16,185,129,0.4)";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      } else if (state.phase === "crashed") {
        // Draw crashed state
        if (pointsRef.current.length > 1) {
          ctx.beginPath();
          ctx.moveTo(pointsRef.current[0].x, pointsRef.current[0].y);
          for (let i = 1; i < pointsRef.current.length; i++) {
            ctx.lineTo(pointsRef.current[i].x, pointsRef.current[i].y);
          }
          ctx.strokeStyle = "rgba(239,68,68,0.6)";
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [state.phase, state.multiplier]);

  const handleBet = useCallback(async () => {
    const amount = parseFloat(betAmount);
    if (!amount || amount < 0.1) {
      toast({ title: "Invalid bet", description: "Minimum bet is $0.10", variant: "destructive" });
      return;
    }
    if (state.phase !== "betting") {
      toast({ title: "Too late", description: "Wait for next round", variant: "destructive" });
      return;
    }
    setBetLoading(true);
    try {
      await apiClient.post("/games/crash/bet", {
        betAmount: amount,
        autoCashout: parseFloat(autoCashout) || undefined,
      });
      setHasBet(true);
      queryClient.invalidateQueries({ queryKey: getGetWalletBalanceQueryKey() });
      toast({ title: "Bet placed!", description: `$${amount.toFixed(2)} — round #${state.roundId}` });
    } catch (e: any) {
      toast({ title: "Error", description: e?.response?.data?.error ?? "Could not place bet", variant: "destructive" });
    } finally {
      setBetLoading(false);
    }
  }, [betAmount, autoCashout, state.phase, state.roundId, toast, queryClient]);

  const handleCashout = useCallback(async () => {
    if (state.phase !== "flying" || !hasBet || cashedOut !== null) return;
    try {
      const res = await apiClient.post<{ multiplier: number; payout: number }>("/games/crash/cashout");
      const data = res.data;
      setCashedOut(data.multiplier);
      queryClient.invalidateQueries({ queryKey: getGetWalletBalanceQueryKey() });
      toast({ title: `Cashed out at ${data.multiplier.toFixed(2)}x!`, description: `Won $${data.payout.toFixed(2)}` });
    } catch (e: any) {
      toast({ title: "Error", description: e?.response?.data?.error ?? "Could not cash out", variant: "destructive" });
    }
  }, [state.phase, hasBet, cashedOut, toast, queryClient]);

  const multiplierColor = state.phase === "crashed" ? "text-red-400" :
    state.multiplier >= 2 ? "text-emerald-400" :
    state.multiplier >= 1.5 ? "text-yellow-400" : "text-white";

  return (
    <div className="space-y-4">
      {/* Multiplier history */}
      <div className="flex gap-1.5 flex-wrap">
        {multiplierHistory.map((h) => (
          <span
            key={h.id}
            className={cn(
              "px-2 py-1 rounded-md text-xs font-bold font-mono",
              h.value >= 2 ? "bg-emerald-500/20 text-emerald-400" :
              h.value >= 1.5 ? "bg-yellow-500/20 text-yellow-400" :
              "bg-red-500/20 text-red-400"
            )}
          >
            {h.value.toFixed(2)}x
          </span>
        ))}
      </div>

      {/* Main game canvas */}
      <div className="bg-[#0e0f17] rounded-2xl border border-white/5 overflow-hidden relative">
        <canvas
          ref={canvasRef}
          width={600}
          height={300}
          className="w-full h-[220px] md:h-[280px]"
        />

        {/* Central multiplier overlay */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          {state.phase === "betting" && (
            <div className="text-center">
              <p className="text-white/40 text-sm mb-2">Next round in</p>
              <p className="text-5xl font-black font-mono text-white">{state.timeLeft}s</p>
              <p className="text-white/40 text-xs mt-2">Placing bets...</p>
            </div>
          )}
          {state.phase === "flying" && (
            <div className="text-center">
              <p className={cn("text-6xl font-black font-mono transition-all", multiplierColor)}>
                {state.multiplier.toFixed(2)}×
              </p>
              {cashedOut && (
                <p className="text-emerald-400 text-sm font-bold mt-2">
                  Cashed out @ {cashedOut.toFixed(2)}×
                </p>
              )}
            </div>
          )}
          {state.phase === "crashed" && (
            <div className="text-center">
              <p className="text-5xl font-black text-red-400">CRASHED!</p>
              <p className="text-2xl font-mono font-bold text-red-400/70 mt-1">
                @ {(state.crashPoint ?? state.multiplier).toFixed(2)}×
              </p>
            </div>
          )}
        </div>

        {/* Live bets */}
        <div className="absolute top-3 right-3 space-y-1 max-h-24 overflow-hidden">
          {state.bets.slice(0, 4).map((bet, i) => (
            <div key={i} className="flex items-center gap-2 bg-black/50 rounded-lg px-2 py-1 text-xs backdrop-blur">
              <span className="text-white/60">{bet.username}</span>
              <span className="text-white font-mono">${bet.amount.toFixed(2)}</span>
              {bet.cashedOut && (
                <span className="text-emerald-400 font-bold">{bet.cashedOut.toFixed(2)}×</span>
              )}
            </div>
          ))}
          {state.bets.length > 0 && (
            <div className="flex items-center gap-1 text-xs text-white/40 px-2">
              <Users className="w-3 h-3" />
              <span>{state.bets.length} betting</span>
            </div>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="bg-[#0e0f17] rounded-2xl p-5 border border-white/5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-white/40 uppercase tracking-widest">Bet Amount</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40 text-sm">$</span>
              <Input
                type="number"
                min="0.1"
                step="0.1"
                value={betAmount}
                onChange={(e) => setBetAmount(e.target.value)}
                disabled={hasBet}
                className="pl-8 bg-white/5 border-white/10 text-white font-mono h-11"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-white/40 uppercase tracking-widest">Auto Cashout</label>
            <div className="relative">
              <TrendingUp className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/40" />
              <Input
                type="number"
                min="1.01"
                step="0.1"
                value={autoCashout}
                onChange={(e) => setAutoCashout(e.target.value)}
                disabled={hasBet}
                placeholder="e.g. 2.0"
                className="pl-8 bg-white/5 border-white/10 text-white font-mono h-11"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {["1.00", "5.00", "10.00", "50.00"].map((a) => (
            <button
              key={a}
              onClick={() => setBetAmount(a)}
              disabled={hasBet}
              className="text-xs py-2 rounded-lg border border-white/10 text-white/60 hover:border-emerald-500/50 hover:text-white transition-all font-mono disabled:opacity-50"
            >
              ${a}
            </button>
          ))}
        </div>

        {state.phase === "flying" && hasBet && !cashedOut ? (
          <Button
            onClick={handleCashout}
            className="w-full h-14 text-base font-black bg-emerald-500 hover:bg-emerald-400 text-black shadow-[0_0_30px_rgba(16,185,129,0.5)] rounded-xl animate-pulse"
          >
            Cash Out @ {state.multiplier.toFixed(2)}×
          </Button>
        ) : (
          <Button
            onClick={handleBet}
            disabled={betLoading || hasBet || state.phase !== "betting"}
            className={cn(
              "w-full h-14 text-base font-black rounded-xl",
              hasBet
                ? "bg-emerald-500/20 border-2 border-emerald-500/50 text-emerald-400 cursor-not-allowed"
                : state.phase === "betting"
                ? "bg-emerald-500 hover:bg-emerald-400 text-black shadow-[0_0_30px_rgba(16,185,129,0.4)]"
                : "bg-white/10 text-white/50 cursor-not-allowed"
            )}
          >
            {betLoading ? "Placing..." :
             hasBet ? `Bet placed — $${parseFloat(betAmount).toFixed(2)}` :
             state.phase === "betting" ? `Bet $${parseFloat(betAmount || "0").toFixed(2)}` :
             "Wait for next round"}
          </Button>
        )}
      </div>
    </div>
  );
}
