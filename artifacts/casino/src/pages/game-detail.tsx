import { useParams } from "wouter";
import { MainLayout } from "@/components/layout/main-layout";
import { 
  useGetGame, 
  getGetGameQueryKey,
} from "@workspace/api-client-react";
import { Loader2, AlertCircle, Dices, Bomb, TrendingUp, Circle, Shield } from "lucide-react";
import { DiceGame } from "@/components/games/dice-game";
import { MinesGame } from "@/components/games/mines-game";
import { CrashGame } from "@/components/games/crash-game";
import { PredictionGame } from "@/components/games/prediction-game";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

const GAME_COMPONENTS: Record<string, React.ComponentType> = {
  dice: DiceGame,
  mines: MinesGame,
  crash: CrashGame,
  prediction: PredictionGame,
};

const GAME_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  dice: Dices,
  mines: Bomb,
  crash: TrendingUp,
  prediction: Circle,
};

const GAME_META: Record<string, { subtitle: string; description: string; houseEdge: string }> = {
  dice: {
    subtitle: "Nova Originals",
    description: "Roll over or under your chosen target. Adjust the win chance and multiplier to suit your style. Instant results, provably fair.",
    houseEdge: "1%",
  },
  mines: {
    subtitle: "Nova Originals",
    description: "Navigate a minefield and reveal safe gems. Cash out at any time to lock in your winnings before hitting a mine.",
    houseEdge: "1%",
  },
  crash: {
    subtitle: "Nova Originals",
    description: "A multiplier that keeps climbing — cash out before it crashes. Set auto cashout or go manual for maximum tension.",
    houseEdge: "1%",
  },
  prediction: {
    subtitle: "Nova Originals",
    description: "Predict whether the next result will be Red or Green. Fast rounds, simple rules, real payouts.",
    houseEdge: "4%",
  },
};

export default function GameDetail() {
  const params = useParams<{ id: string }>();
  const gameId = parseInt(params.id || "0", 10);
  const { user } = useAuth();
  
  const { data: game, isLoading, error } = useGetGame(gameId, { 
    query: { 
      enabled: !!gameId, 
      queryKey: getGetGameQueryKey(gameId) 
    } 
  });

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  if (error || !game) {
    return (
      <MainLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center gap-4">
          <AlertCircle className="w-12 h-12 text-destructive" />
          <h2 className="text-xl font-bold text-white">Game not found</h2>
          <p className="text-muted-foreground">This game does not exist or is unavailable.</p>
          <Link href="/"><Button variant="outline">Back to Lobby</Button></Link>
        </div>
      </MainLayout>
    );
  }

  const GameComponent = GAME_COMPONENTS[game.slug];
  const GameIcon = GAME_ICONS[game.slug];
  const meta = GAME_META[game.slug];

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-start gap-4">
          {GameIcon && (
            <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
              <GameIcon className="w-7 h-7 text-primary" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="text-xs text-primary font-bold uppercase tracking-widest">
                {meta?.subtitle ?? game.category}
              </span>
              <div className="flex items-center gap-1 text-xs text-white/40 bg-white/5 px-2 py-0.5 rounded-full border border-white/10">
                <Shield className="w-3 h-3" />
                Provably Fair
              </div>
            </div>
            <h1 className="text-3xl font-black text-white">{game.name}</h1>
            {meta && <p className="text-white/50 text-sm mt-1">{meta.description}</p>}
          </div>
        </div>

        {/* Stats bar */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "House Edge", value: meta?.houseEdge ?? "1%" },
            { label: "Min Bet", value: "$0.10" },
            { label: "Max Bet", value: "$1,000" },
          ].map((stat) => (
            <div key={stat.label} className="bg-sidebar rounded-xl border border-white/5 p-4 text-center">
              <p className="text-xs text-white/40 mb-1">{stat.label}</p>
              <p className="text-lg font-bold text-white">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Game area */}
        {!user ? (
          <div className="bg-sidebar rounded-2xl border border-white/5 p-12 flex flex-col items-center gap-4 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Shield className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-xl font-bold text-white">Sign in to Play</h2>
            <p className="text-white/50 text-sm max-w-xs">
              Create a free account to start playing {game.name}.
            </p>
            <div className="flex gap-3 mt-2">
              <Link href="/login">
                <Button variant="outline" className="border-white/20 text-white hover:border-white/40">
                  Sign In
                </Button>
              </Link>
              <Link href="/register">
                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold">
                  Create Account
                </Button>
              </Link>
            </div>
          </div>
        ) : GameComponent ? (
          <GameComponent />
        ) : (
          <div className="bg-sidebar rounded-2xl border border-white/5 p-12 text-center">
            <p className="text-white/50">This game is coming soon.</p>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
