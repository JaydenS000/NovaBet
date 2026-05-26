import { Link } from "wouter";
import { useListGames, useGetLiveFeed, getGetLiveFeedQueryKey } from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui/button";
import { Play, TrendingUp, Dices, Bomb, Circle, Zap, ChevronRight, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { LiveBetFeed } from "@/components/games/live-feed";

const GAME_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  dice: Dices,
  mines: Bomb,
  crash: TrendingUp,
  prediction: Circle,
};

const GAME_GRADIENTS: Record<string, string> = {
  dice: "from-blue-600/20 to-transparent",
  mines: "from-red-600/20 to-transparent",
  crash: "from-emerald-600/20 to-transparent",
  prediction: "from-purple-600/20 to-transparent",
};

const GAME_ACCENT: Record<string, string> = {
  dice: "border-blue-500/20 hover:border-blue-500/50 hover:shadow-[0_0_30px_rgba(59,130,246,0.12)]",
  mines: "border-red-500/20 hover:border-red-500/50 hover:shadow-[0_0_30px_rgba(239,68,68,0.12)]",
  crash: "border-emerald-500/20 hover:border-emerald-500/50 hover:shadow-[0_0_30px_rgba(16,185,129,0.12)]",
  prediction: "border-purple-500/20 hover:border-purple-500/50 hover:shadow-[0_0_30px_rgba(168,85,247,0.12)]",
};

const GAME_ICON_COLOR: Record<string, string> = {
  dice: "text-blue-400 bg-blue-500/10",
  mines: "text-red-400 bg-red-500/10",
  crash: "text-emerald-400 bg-emerald-500/10",
  prediction: "text-purple-400 bg-purple-500/10",
};

const GAME_TAG: Record<string, string> = {
  dice: "Adjustable odds",
  mines: "Growing multiplier",
  crash: "Multiplayer live",
  prediction: "Fast rounds",
};

function LiveFeedTicker() {
  const { data: feed = [] } = useGetLiveFeed({
    query: { queryKey: getGetLiveFeedQueryKey(), refetchInterval: 6000 },
  });

  if (!feed.length) return null;

  return (
    <div className="w-full border-y border-white/[0.06] bg-sidebar/40 py-2.5 overflow-hidden relative">
      <div className="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-background to-transparent z-10" />
      <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-background to-transparent z-10" />
      <div className="flex gap-10 whitespace-nowrap animate-[marquee_45s_linear_infinite]">
        {[...feed, ...feed].map((item, i) => (
          <div key={`${item.id}-${i}`} className="flex items-center gap-2 text-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_5px_rgba(16,185,129,0.8)]" />
            <span className="text-white/40 font-medium">{item.username}</span>
            <span className="text-white/25">won</span>
            <span className="text-emerald-400 font-bold font-mono">${Number(item.winAmount).toFixed(2)}</span>
            <span className="text-white/25">in</span>
            <span className="text-white/60 font-semibold">{item.gameName}</span>
            <span className="text-white/30 bg-white/5 px-1.5 py-0.5 rounded text-xs font-mono">{item.multiplier}x</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  const { data: gamesData, isLoading } = useListGames({ limit: 20 });
  const games = gamesData?.games ?? [];

  return (
    <MainLayout>
      <div className="space-y-8">
        <LiveFeedTicker />

        {/* Hero banner */}
        <div className="relative rounded-2xl overflow-hidden border border-white/[0.06] bg-gradient-to-br from-[#111318] to-[#0a0b0f]">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_30%,_rgba(16,185,129,0.1),_transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_80%,_rgba(59,130,246,0.06),_transparent_50%)]" />
          <div className="relative z-10 px-8 py-12 md:px-14 md:py-16">
            <div className="flex items-center gap-2 mb-5">
              <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/25 rounded-full px-3 py-1">
                <Zap className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />
                <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-widest">Nova Originals</span>
              </div>
              <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-full px-3 py-1">
                <Shield className="w-3.5 h-3.5 text-white/50" />
                <span className="text-[11px] font-semibold text-white/40 uppercase tracking-widest">Provably Fair</span>
              </div>
            </div>
            <h1 className="text-4xl md:text-6xl font-black text-white mb-3 leading-[1.05] tracking-tight">
              Play. Win.<br />
              <span className="text-emerald-400">Repeat.</span>
            </h1>
            <p className="text-white/40 text-lg max-w-md mb-8 leading-relaxed">
              In-house casino games with real payouts and a 1% house edge. No tricks, no gimmicks.
            </p>
            <div className="flex items-center gap-3 flex-wrap">
              <Link href="/register">
                <Button size="lg" className="bg-emerald-500 hover:bg-emerald-400 text-black font-bold shadow-[0_0_30px_rgba(16,185,129,0.35)] hover:shadow-[0_0_40px_rgba(16,185,129,0.5)] transition-all px-8 h-12">
                  <Play className="w-4 h-4 mr-2 fill-current" />
                  Start Playing
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="outline" className="border-white/10 text-white/60 hover:text-white hover:border-white/25 h-12 px-8">
                  Sign In
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Games grid */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-2xl font-black text-white tracking-tight">Nova Originals</h2>
              <p className="text-white/35 text-sm mt-0.5">4 exclusive games — all provably fair</p>
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-56 rounded-2xl bg-sidebar/50 animate-pulse border border-white/5" />
              ))}
            </div>
          ) : games.length === 0 ? (
            <div className="text-center py-16 text-white/30">
              <Dices className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="font-medium">No games loaded yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {games.map((game) => {
                const Icon = GAME_ICONS[game.slug] ?? Dices;
                const gradient = GAME_GRADIENTS[game.slug] ?? "from-white/5 to-transparent";
                const accent = GAME_ACCENT[game.slug] ?? "border-white/10";
                const iconColor = GAME_ICON_COLOR[game.slug] ?? "text-white/50 bg-white/5";
                const tag = GAME_TAG[game.slug];

                return (
                  <Link key={game.id} href={`/games/${game.id}`}>
                    <div className={cn(
                      "group relative rounded-2xl border bg-[#111318] p-5 cursor-pointer transition-all duration-300 overflow-hidden",
                      accent
                    )}>
                      <div className={cn("absolute inset-0 bg-gradient-to-br opacity-50 transition-opacity duration-300 group-hover:opacity-80", gradient)} />

                      <div className="relative z-10 flex flex-col gap-4">
                        <div className="flex items-start justify-between">
                          <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110", iconColor)}>
                            <Icon className="w-5.5 h-5.5" />
                          </div>
                          {tag && (
                            <span className="text-[10px] text-white/35 bg-white/5 border border-white/8 px-2 py-0.5 rounded-full uppercase tracking-wider font-semibold">
                              {tag}
                            </span>
                          )}
                        </div>

                        <div>
                          <h3 className="text-base font-black text-white mb-1 tracking-tight">{game.name}</h3>
                          <p className="text-white/35 text-xs leading-relaxed line-clamp-2">{game.description}</p>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-white/[0.06]">
                          <div className="flex items-center gap-4">
                            <div>
                              <p className="text-[9px] text-white/25 uppercase tracking-wider">RTP</p>
                              <p className="text-xs font-bold text-white">{game.rtp}%</p>
                            </div>
                            <div>
                              <p className="text-[9px] text-white/25 uppercase tracking-wider">Plays</p>
                              <p className="text-xs font-bold text-white">{((game.playCount ?? 0) / 1000).toFixed(1)}k</p>
                            </div>
                          </div>
                          <Button size="sm" className="bg-white/8 hover:bg-emerald-500/20 text-white/70 hover:text-emerald-400 border border-white/10 hover:border-emerald-500/30 h-7 px-3 text-xs font-bold transition-all">
                            <Play className="w-3 h-3 mr-1 fill-current" />
                            Play
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Live bet feed + stats side by side on large screens */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">
          <LiveBetFeed />

          {/* Stats sidebar */}
          <div className="flex flex-col gap-4">
            {[
              { label: "House Edge", value: "1%", sub: "Industry-lowest", color: "text-emerald-400" },
              { label: "Provably Fair", value: "100%", sub: "All games verified", color: "text-blue-400" },
              { label: "Payout Speed", value: "Instant", sub: "No delays ever", color: "text-purple-400" },
            ].map((stat) => (
              <div key={stat.label} className="bg-[#111318] rounded-2xl border border-white/[0.06] p-5 text-center flex-1 flex flex-col justify-center">
                <p className={cn("text-2xl font-black tracking-tight", stat.color)}>{stat.value}</p>
                <p className="text-xs font-bold text-white/50 mt-1.5 uppercase tracking-wider">{stat.label}</p>
                <p className="text-xs text-white/25 mt-0.5">{stat.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
