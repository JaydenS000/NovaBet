import { useState, useEffect, useRef } from "react";
import { useGetLiveFeed, getGetLiveFeedQueryKey } from "@workspace/api-client-react";
import type { LiveFeedEntry } from "@workspace/api-client-react";
import { TrendingUp, Dices, Bomb, Circle, Zap, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Config ────────────────────────────────────────────────────────────────

const GAME_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  dice: Dices,
  crash: TrendingUp,
  mines: Bomb,
  prediction: Circle,
};

const GAME_SLUG: Record<string, string> = {
  "Nova Dice": "dice",
  "Nova Crash": "crash",
  "Nova Mines": "mines",
  "Nova Prediction": "prediction",
};

const AVATAR_COLORS = [
  "bg-blue-500", "bg-purple-500", "bg-emerald-500", "bg-pink-500",
  "bg-orange-500", "bg-yellow-500", "bg-red-500", "bg-teal-500",
];

function avatarColor(username: string) {
  let h = 0;
  for (let i = 0; i < username.length; i++) h = username.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

// ─── Multiplier badge ──────────────────────────────────────────────────────

function MultiplierBadge({ value }: { value: number }) {
  if (value >= 50) return (
    <span className="font-black font-mono text-xs px-1.5 py-0.5 rounded bg-yellow-400/15 text-yellow-300 border border-yellow-400/30 shadow-[0_0_8px_rgba(250,204,21,0.3)]">
      {value.toFixed(2)}×
    </span>
  );
  if (value >= 10) return (
    <span className="font-bold font-mono text-xs px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/25">
      {value.toFixed(2)}×
    </span>
  );
  if (value >= 5) return (
    <span className="font-bold font-mono text-xs px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
      {value.toFixed(2)}×
    </span>
  );
  if (value >= 2) return (
    <span className="font-bold font-mono text-xs px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-400 border border-blue-500/20">
      {value.toFixed(2)}×
    </span>
  );
  return (
    <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-white/5 text-white/40 border border-white/8">
      {value.toFixed(2)}×
    </span>
  );
}

// ─── Single row ────────────────────────────────────────────────────────────

function FeedRow({ entry, isNew }: { entry: LiveFeedEntry; isNew: boolean }) {
  const slug = GAME_SLUG[entry.gameName] ?? "dice";
  const Icon = GAME_ICONS[slug] ?? Dices;
  const isWin = entry.winAmount > entry.betAmount;
  const bgColor = avatarColor(entry.username);

  return (
    <div className={cn(
      "group grid grid-cols-[auto_1fr_auto_auto] items-center gap-3 px-4 py-2.5 border-b border-white/[0.04] hover:bg-white/[0.025] transition-colors",
      isNew && "feed-entry-new"
    )}>
      {/* Avatar */}
      <div className={cn("w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-black text-white flex-shrink-0", bgColor)}>
        {entry.username.charAt(0).toUpperCase()}
      </div>

      {/* User + game */}
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-semibold text-white/80 truncate max-w-[90px]">{entry.username}</span>
          <span className="text-white/20 text-[10px]">in</span>
          <Icon className="w-3 h-3 text-white/35 flex-shrink-0" />
          <span className="text-[11px] text-white/35 truncate hidden sm:block">{entry.gameName}</span>
        </div>
        <div className="text-[10px] text-white/25 mt-0.5 font-mono">
          bet ${entry.betAmount.toFixed(2)}
        </div>
      </div>

      {/* Multiplier */}
      <MultiplierBadge value={entry.multiplier} />

      {/* Win amount */}
      <div className="text-right min-w-[68px]">
        <div className={cn(
          "text-sm font-black font-mono flex items-center justify-end gap-0.5",
          isWin ? "text-emerald-400" : "text-white/30"
        )}>
          {isWin && <ArrowUpRight className="w-3 h-3" />}
          ${entry.winAmount.toFixed(2)}
        </div>
      </div>
    </div>
  );
}

// ─── Filter tabs ──────────────────────────────────────────────────────────

type Filter = "all" | "lucky" | "big";

const FILTERS: { id: Filter; label: string; min?: number }[] = [
  { id: "all", label: "All Bets" },
  { id: "lucky", label: "5× +" , min: 5 },
  { id: "big", label: "10× +", min: 10 },
];

// ─── Main component ────────────────────────────────────────────────────────

export function LiveBetFeed() {
  const [filter, setFilter] = useState<Filter>("all");
  const [newIds, setNewIds] = useState<Set<number>>(new Set());
  const prevIds = useRef<Set<number>>(new Set());
  const initialized = useRef(false);

  const { data: rawFeed = [] } = useGetLiveFeed({
    query: {
      queryKey: getGetLiveFeedQueryKey(),
      refetchInterval: 4000,
      refetchIntervalInBackground: false,
    },
  });

  // Detect new entries
  useEffect(() => {
    if (!rawFeed.length) return;

    if (!initialized.current) {
      rawFeed.forEach(e => prevIds.current.add(e.id));
      initialized.current = true;
      return;
    }

    const incoming = rawFeed.filter(e => !prevIds.current.has(e.id));
    if (incoming.length) {
      const ids = new Set(incoming.map(e => e.id));
      setNewIds(prev => new Set([...prev, ...ids]));
      incoming.forEach(e => prevIds.current.add(e.id));
      // Clear new-entry class after animation
      setTimeout(() => {
        setNewIds(prev => {
          const next = new Set(prev);
          ids.forEach(id => next.delete(id));
          return next;
        });
      }, 700);
    }
  }, [rawFeed]);

  const minMult = FILTERS.find(f => f.id === filter)?.min;
  const feed = minMult ? rawFeed.filter(e => e.multiplier >= minMult) : rawFeed;
  const liveCount = rawFeed.length;

  return (
    <div className="rounded-2xl border border-white/[0.06] bg-[#0e0f13] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.8)] animate-pulse" />
            <span className="text-sm font-black text-white uppercase tracking-wide">Live Feed</span>
          </div>
          <span className="text-[10px] text-emerald-400/70 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-2 py-0.5 font-mono">
            {liveCount} recent
          </span>
        </div>

        {/* Filter pills */}
        <div className="flex items-center gap-1">
          {FILTERS.map(f => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "text-[11px] font-bold px-2.5 py-1 rounded-full transition-all",
                filter === f.id
                  ? "bg-white/10 text-white"
                  : "text-white/35 hover:text-white/60 hover:bg-white/5"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Column headers */}
      <div className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-3 px-4 py-2 bg-white/[0.015]">
        <div className="w-7" />
        <span className="text-[10px] text-white/25 uppercase tracking-wider font-semibold">Player</span>
        <span className="text-[10px] text-white/25 uppercase tracking-wider font-semibold">Mult</span>
        <span className="text-[10px] text-white/25 uppercase tracking-wider font-semibold text-right min-w-[68px]">Payout</span>
      </div>

      {/* Rows */}
      <div className="max-h-[340px] overflow-y-auto scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/10">
        {feed.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/8 flex items-center justify-center">
              <Zap className="w-6 h-6 text-white/20" />
            </div>
            <div>
              <p className="text-white/40 font-semibold text-sm">No bets yet</p>
              <p className="text-white/20 text-xs mt-0.5">Play a game to see the live feed</p>
            </div>
          </div>
        ) : (
          feed.map(entry => (
            <FeedRow
              key={entry.id}
              entry={entry}
              isNew={newIds.has(entry.id)}
            />
          ))
        )}
      </div>
    </div>
  );
}
