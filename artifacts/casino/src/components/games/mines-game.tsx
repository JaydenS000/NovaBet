import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { getGetWalletBalanceQueryKey } from "@workspace/api-client-react";
import { apiClient } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { Bomb, Diamond, DollarSign } from "lucide-react";

interface MinesSession {
  gameId: string;
  mineCount: number;
  totalTiles: number;
  currentMultiplier: number;
  nextMultiplier: number;
}

interface RevealResult {
  isMine: boolean;
  tileIndex: number;
  revealed: number[];
  multiplier: number;
  nextMultiplier: number;
  payout: number;
  gameOver: boolean;
  minePositions?: number[];
  allSafeRevealed?: boolean;
  balance: number;
}

interface CashoutResult {
  payout: number;
  multiplier: number;
  minePositions: number[];
  revealed: number[];
  balance: number;
}

export function MinesGame() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [betAmount, setBetAmount] = useState("1.00");
  const [mineCount, setMineCount] = useState(3);
  const [session, setSession] = useState<MinesSession | null>(null);
  const [revealed, setRevealed] = useState<number[]>([]);
  const [minePositions, setMinePositions] = useState<number[]>([]);
  const [gameOver, setGameOver] = useState<"win" | "loss" | null>(null);
  const [currentMultiplier, setCurrentMultiplier] = useState(1);
  const [nextMultiplier, setNextMultiplier] = useState(1);
  const [currentPayout, setCurrentPayout] = useState(0);
  const [loading, setLoading] = useState(false);
  const [revealingTile, setRevealingTile] = useState<number | null>(null);

  const canStart = !session;
  const canReveal = !!session && gameOver === null;
  const canCashout = !!session && revealed.length > 0 && gameOver === null;

  const handleStart = useCallback(async () => {
    const amount = parseFloat(betAmount);
    if (!amount || amount < 0.1) {
      toast({ title: "Invalid bet", description: "Minimum bet is $0.10", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const res = await apiClient.post<MinesSession>("/games/mines/start", { betAmount: amount, mineCount });
      const data = res.data;
      setSession(data);
      setRevealed([]);
      setMinePositions([]);
      setGameOver(null);
      setCurrentMultiplier(1);
      setNextMultiplier(data.nextMultiplier);
      setCurrentPayout(0);
    } catch (e: any) {
      toast({ title: "Error", description: e?.response?.data?.error ?? "Could not start game", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [betAmount, mineCount, toast]);

  const handleReveal = useCallback(async (tileIndex: number) => {
    if (!session || !canReveal || revealed.includes(tileIndex) || revealingTile !== null) return;
    setRevealingTile(tileIndex);

    try {
      const res = await apiClient.post<RevealResult>("/games/mines/reveal", { gameId: session.gameId, tileIndex });
      const data = res.data;

      setRevealed(data.revealed);
      setCurrentMultiplier(data.multiplier);
      if (data.nextMultiplier) setNextMultiplier(data.nextMultiplier);
      setCurrentPayout(data.payout);

      if (data.isMine) {
        setMinePositions(data.minePositions ?? [tileIndex]);
        setGameOver("loss");
        setSession(null);
        queryClient.invalidateQueries({ queryKey: getGetWalletBalanceQueryKey() });
        toast({ title: "Boom! Hit a mine!", description: "Better luck next time.", variant: "destructive" });
      } else if (data.allSafeRevealed) {
        setGameOver("win");
        setSession(null);
        queryClient.invalidateQueries({ queryKey: getGetWalletBalanceQueryKey() });
        toast({ title: `All safe tiles revealed!`, description: `Won $${data.payout.toFixed(2)}!` });
      }
    } catch (e: any) {
      toast({ title: "Error", description: e?.response?.data?.error ?? "Could not reveal tile", variant: "destructive" });
    } finally {
      setRevealingTile(null);
    }
  }, [session, canReveal, revealed, revealingTile, queryClient, toast]);

  const handleCashout = useCallback(async () => {
    if (!session || !canCashout) return;
    setLoading(true);
    try {
      const res = await apiClient.post<CashoutResult>("/games/mines/cashout", { gameId: session.gameId });
      const data = res.data;
      setMinePositions(data.minePositions);
      setRevealed(data.revealed);
      setGameOver("win");
      setSession(null);
      setCurrentPayout(data.payout);
      queryClient.invalidateQueries({ queryKey: getGetWalletBalanceQueryKey() });
      toast({ title: `Cashed out $${data.payout.toFixed(2)}!`, description: `${data.multiplier.toFixed(2)}x multiplier` });
    } catch (e: any) {
      toast({ title: "Error", description: e?.response?.data?.error ?? "Could not cashout", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [session, canCashout, queryClient, toast]);

  const handleNewGame = () => {
    setSession(null);
    setRevealed([]);
    setMinePositions([]);
    setGameOver(null);
    setCurrentMultiplier(1);
    setCurrentPayout(0);
  };

  return (
    <div className="space-y-5">
      {/* Stats bar */}
      {session && (
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-[#0e0f17] rounded-xl p-3 border border-white/5 text-center">
            <p className="text-xs text-white/40 mb-1">Multiplier</p>
            <p className="text-xl font-black font-mono text-emerald-400">{currentMultiplier.toFixed(2)}x</p>
          </div>
          <div className="bg-[#0e0f17] rounded-xl p-3 border border-white/5 text-center">
            <p className="text-xs text-white/40 mb-1">Next tile</p>
            <p className="text-xl font-black font-mono text-white">{nextMultiplier.toFixed(2)}x</p>
          </div>
          <div className="bg-[#0e0f17] rounded-xl p-3 border border-white/5 text-center">
            <p className="text-xs text-white/40 mb-1">Payout</p>
            <p className="text-xl font-black font-mono text-white">${currentPayout.toFixed(2)}</p>
          </div>
        </div>
      )}

      {gameOver && (
        <div className={cn(
          "rounded-2xl p-4 border text-center",
          gameOver === "win" ? "bg-emerald-500/10 border-emerald-500/30" : "bg-red-500/10 border-red-500/30"
        )}>
          <p className={cn("text-xl font-black", gameOver === "win" ? "text-emerald-400" : "text-red-400")}>
            {gameOver === "win" ? `Won $${currentPayout.toFixed(2)}!` : "You hit a mine!"}
          </p>
        </div>
      )}

      {/* Grid */}
      <div className="bg-[#0e0f17] rounded-2xl p-4 border border-white/5">
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: 25 }, (_, i) => {
            const isRevealed = revealed.includes(i);
            const isMinePos = minePositions.includes(i);
            const isRevealingThis = revealingTile === i;

            return (
              <button
                key={i}
                onClick={() => handleReveal(i)}
                disabled={!canReveal || isRevealed || isMinePos}
                className={cn(
                  "aspect-square rounded-xl border-2 flex items-center justify-center transition-all duration-200 text-xl",
                  !canReveal && !isRevealed && !isMinePos
                    ? "bg-white/5 border-white/10 cursor-not-allowed opacity-50"
                    : isRevealingThis
                    ? "bg-white/10 border-white/20 scale-95 animate-pulse"
                    : isMinePos
                    ? "bg-red-500/20 border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.3)]"
                    : isRevealed
                    ? "bg-emerald-500/20 border-emerald-500/50 shadow-[0_0_10px_rgba(16,185,129,0.2)]"
                    : canReveal
                    ? "bg-white/5 border-white/10 hover:bg-emerald-500/10 hover:border-emerald-500/30 hover:scale-105 cursor-pointer"
                    : "bg-white/5 border-white/10"
                )}
              >
                {isMinePos ? (
                  <Bomb className="w-5 h-5 text-red-400" />
                ) : isRevealed ? (
                  <Diamond className="w-5 h-5 text-emerald-400" />
                ) : isRevealingThis ? (
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Controls */}
      <div className="bg-[#0e0f17] rounded-2xl p-5 border border-white/5 space-y-4">
        {canStart && (
          <>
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
                {["0.50", "1.00", "5.00", "10.00"].map((a) => (
                  <button
                    key={a}
                    onClick={() => setBetAmount(a)}
                    className="text-xs py-2 rounded-lg border border-white/10 text-white/60 hover:border-emerald-500/50 hover:text-white transition-all font-mono"
                  >
                    ${a}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs text-white/40 uppercase tracking-widest">Number of Mines</label>
              <div className="grid grid-cols-4 gap-2">
                {[1, 3, 5, 10, 15, 20, 24].map((n) => (
                  <button
                    key={n}
                    onClick={() => setMineCount(n)}
                    className={cn(
                      "py-2 rounded-lg border text-sm font-bold transition-all flex items-center justify-center gap-1",
                      mineCount === n
                        ? "bg-red-500/20 border-red-500/60 text-red-400"
                        : "border-white/10 text-white/60 hover:border-white/20 hover:text-white"
                    )}
                  >
                    <Bomb className="w-3 h-3" /> {n}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {gameOver ? (
          <Button
            onClick={handleNewGame}
            className="w-full h-14 text-base font-black bg-emerald-500 hover:bg-emerald-400 text-black rounded-xl"
          >
            Play Again
          </Button>
        ) : session ? (
          <Button
            onClick={handleCashout}
            disabled={!canCashout || loading}
            className="w-full h-14 text-base font-black bg-emerald-500 hover:bg-emerald-400 text-black shadow-[0_0_30px_rgba(16,185,129,0.4)] rounded-xl"
          >
            <DollarSign className="w-5 h-5 mr-2" />
            Cash Out ${currentPayout.toFixed(2)}
          </Button>
        ) : (
          <Button
            onClick={handleStart}
            disabled={loading}
            className="w-full h-14 text-base font-black bg-emerald-500 hover:bg-emerald-400 text-black shadow-[0_0_30px_rgba(16,185,129,0.4)] rounded-xl"
          >
            <Bomb className="w-5 h-5 mr-2" />
            {loading ? "Starting..." : "Start Game"}
          </Button>
        )}
      </div>
    </div>
  );
}
