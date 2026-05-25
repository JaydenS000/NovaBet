import { useParams } from "wouter";
import { MainLayout } from "@/components/layout/main-layout";
import { 
  useGetGame, 
  getGetGameQueryKey,
  useLaunchGame
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Play, AlertCircle } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/lib/auth";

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

  const launchGame = useLaunchGame();
  const [sessionUrl, setSessionUrl] = useState<string | null>(null);

  const handlePlay = async () => {
    if (!user) {
      // Need login, maybe redirect or show toast
      return;
    }
    
    try {
      const res = await launchGame.mutateAsync({ id: gameId });
      setSessionUrl(res.launchUrl);
    } catch (e) {
      console.error(e);
    }
  };

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex-1 flex items-center justify-center p-8 min-h-[50vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  if (error || !game) {
    return (
      <MainLayout>
        <div className="flex-1 flex flex-col items-center justify-center p-8 min-h-[50vh] text-center">
          <AlertCircle className="w-12 h-12 text-destructive mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Game not found</h2>
          <p className="text-muted-foreground">The game you are looking for does not exist or is currently unavailable.</p>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="flex flex-col gap-6 p-4 md:p-8">
        
        {/* Game Area */}
        <div className="w-full aspect-video md:aspect-[21/9] bg-black rounded-xl overflow-hidden border border-border relative flex items-center justify-center">
          {sessionUrl ? (
            <iframe 
              src={sessionUrl}
              className="w-full h-full border-0"
              allowFullScreen
            />
          ) : (
            <>
              <img 
                src={game.imageUrl || `/images/slots.png`}
                alt={game.name}
                className="absolute inset-0 w-full h-full object-cover opacity-30"
              />
              <div className="relative z-10 flex flex-col items-center gap-4">
                <Button 
                  size="lg" 
                  className="bg-primary text-primary-foreground hover:bg-primary/90 text-lg h-14 px-8 rounded-full"
                  onClick={handlePlay}
                  disabled={launchGame.isPending}
                >
                  {launchGame.isPending ? <Loader2 className="w-6 h-6 mr-2 animate-spin" /> : <Play className="w-6 h-6 mr-2 fill-current" />}
                  Play Now
                </Button>
                {!user && (
                  <p className="text-sm text-muted-foreground">You must be logged in to play.</p>
                )}
              </div>
            </>
          )}
        </div>

        {/* Game Info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="col-span-1 md:col-span-2 bg-card border-border">
            <CardHeader>
              <CardTitle className="text-2xl">{game.name}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>{game.description || "Experience the thrill of " + game.name + " provided by " + game.provider + "."}</p>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
                <div className="bg-background rounded-lg p-3 border border-border">
                  <span className="text-xs text-muted-foreground uppercase tracking-wider block mb-1">Provider</span>
                  <span className="text-white font-medium">{game.provider}</span>
                </div>
                <div className="bg-background rounded-lg p-3 border border-border">
                  <span className="text-xs text-muted-foreground uppercase tracking-wider block mb-1">RTP</span>
                  <span className="text-white font-medium">{game.rtp}%</span>
                </div>
                <div className="bg-background rounded-lg p-3 border border-border">
                  <span className="text-xs text-muted-foreground uppercase tracking-wider block mb-1">Min Bet</span>
                  <span className="text-white font-medium">${game.minBet?.toFixed(2) || '0.10'}</span>
                </div>
                <div className="bg-background rounded-lg p-3 border border-border">
                  <span className="text-xs text-muted-foreground uppercase tracking-wider block mb-1">Category</span>
                  <span className="text-white font-medium capitalize">{game.category}</span>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg text-primary">Recent Big Wins</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Mock recent wins for this game since we don't have a specific endpoint */}
                {[
                  { user: "CryptoWhale", amount: 1500.50, mult: 150 },
                  { user: "LuckySpin", amount: 450.20, mult: 45 },
                  { user: "HighRoller", amount: 3200.00, mult: 320 },
                ].map((win, i) => (
                  <div key={i} className="flex justify-between items-center p-3 rounded-lg bg-background border border-border">
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-white">{win.user}</span>
                      <span className="text-xs text-accent font-bold">{win.mult}x</span>
                    </div>
                    <span className="text-primary font-bold">${win.amount.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}
