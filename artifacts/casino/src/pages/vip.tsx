import { MainLayout } from "@/components/layout/main-layout";
import { 
  useGetVipStatus, 
  useGetVipTiers,
  getGetVipStatusQueryKey,
  getGetVipTiersQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Crown, Gem, Zap, Shield, Loader2, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/lib/auth";

export default function VIP() {
  const { user } = useAuth();
  
  const { data: status, isLoading: statusLoading } = useGetVipStatus({
    query: { queryKey: getGetVipStatusQueryKey(), enabled: !!user }
  });

  const { data: tiers = [], isLoading: tiersLoading } = useGetVipTiers({
    query: { queryKey: getGetVipTiersQueryKey() }
  });

  const progress = status ? 
    Math.min(100, (status.points / (status.points + status.pointsToNextTier)) * 100) : 0;

  return (
    <MainLayout>
      <div className="flex flex-col gap-8 p-4 md:p-8">
        
        {/* VIP Header Card */}
        <Card className="bg-card border-border overflow-hidden relative">
          {/* Decorative background elements */}
          <div className="absolute top-[-50%] right-[-10%] w-[60%] h-[200%] bg-accent/5 rounded-full blur-[100px] pointer-events-none" />
          <div className="absolute top-[-50%] left-[-10%] w-[40%] h-[200%] bg-primary/5 rounded-full blur-[100px] pointer-events-none" />
          
          <CardContent className="p-8 md:p-12 relative z-10 flex flex-col md:flex-row items-center gap-8">
            <div className="flex-shrink-0 w-32 h-32 rounded-full bg-gradient-to-br from-accent/20 to-accent/5 border-2 border-accent/30 flex items-center justify-center relative shadow-[0_0_50px_rgba(255,215,0,0.15)]">
              <Crown className="w-16 h-16 text-accent drop-shadow-lg" />
              {status && (
                <div className="absolute -bottom-4 bg-accent text-accent-foreground font-bold px-4 py-1 rounded-full text-sm shadow-lg uppercase tracking-wider">
                  Tier {status.tier}
                </div>
              )}
            </div>
            
            <div className="flex-1 text-center md:text-left w-full">
              <h1 className="text-4xl md:text-5xl font-bold text-white mb-2 font-serif tracking-tight">Nova VIP Club</h1>
              <p className="text-lg text-muted-foreground mb-8 max-w-2xl">
                Exclusive rewards, dedicated hosts, and unparalleled cashback for our most dedicated players.
              </p>
              
              {statusLoading ? (
                <Loader2 className="w-8 h-8 animate-spin text-accent mx-auto md:mx-0" />
              ) : status ? (
                <div className="space-y-4 max-w-xl">
                  <div className="flex justify-between items-end">
                    <div>
                      <span className="text-sm text-muted-foreground uppercase tracking-wider">Current Tier</span>
                      <p className="text-2xl font-bold text-accent">{status.tierName}</p>
                    </div>
                    {status.nextTierName && (
                      <div className="text-right">
                        <span className="text-sm text-muted-foreground uppercase tracking-wider">Next Tier</span>
                        <p className="text-lg font-bold text-white">{status.nextTierName}</p>
                      </div>
                    )}
                  </div>
                  
                  <div>
                    <Progress value={progress} className="h-3 bg-muted [&>div]:bg-accent shadow-[0_0_15px_rgba(255,215,0,0.2)]" />
                    <div className="flex justify-between mt-2 text-sm text-muted-foreground">
                      <span>{status.points.toLocaleString()} pts</span>
                      {status.nextTierName && <span>{status.pointsToNextTier.toLocaleString()} pts to go</span>}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-background/50 border border-border p-4 rounded-xl text-center">
                  <p className="text-muted-foreground">Log in to view your VIP status and progress.</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Current Perks */}
        {status && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-card border-border bg-gradient-to-br from-card to-primary/5">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center">
                  <Zap className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground uppercase tracking-wider">Cashback</p>
                  <p className="text-3xl font-bold text-white">{status.cashbackRate}%</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-card border-border bg-gradient-to-br from-card to-secondary/5">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-secondary/20 flex items-center justify-center">
                  <Gem className="w-6 h-6 text-secondary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground uppercase tracking-wider">Rakeback</p>
                  <p className="text-3xl font-bold text-white">{status.rakebackRate}%</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-card border-border bg-gradient-to-br from-card to-accent/5">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-accent/20 flex items-center justify-center">
                  <Shield className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground uppercase tracking-wider">Weekly Bonus</p>
                  <p className="text-3xl font-bold text-white">{status.weeklyBonus ? `$${status.weeklyBonus}` : 'Locked'}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Tiers Comparison */}
        <div>
          <h2 className="text-2xl font-bold text-white mb-6 font-serif">Tier Benefits</h2>
          {tiersLoading ? (
            <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {tiers.map((t) => {
                const isCurrent = status?.tier === t.tier;
                return (
                  <Card key={t.tier} className={`bg-card border-border relative overflow-hidden transition-all duration-300 ${isCurrent ? 'ring-2 ring-accent scale-105 shadow-[0_0_30px_rgba(255,215,0,0.1)] z-10' : 'hover:border-muted-foreground/30'}`}>
                    {isCurrent && (
                      <div className="absolute top-0 right-0 bg-accent text-accent-foreground text-xs font-bold px-3 py-1 rounded-bl-lg uppercase tracking-wider">
                        Current
                      </div>
                    )}
                    <CardHeader className="text-center pb-4">
                      <div className="mx-auto w-16 h-16 rounded-full mb-4 flex items-center justify-center" style={{ backgroundColor: `${t.color}20`, border: `2px solid ${t.color}50` }}>
                        <Crown className="w-8 h-8 drop-shadow-md" style={{ color: t.color }} />
                      </div>
                      <CardTitle className="text-2xl font-bold font-serif" style={{ color: t.color }}>{t.name}</CardTitle>
                      <CardDescription className="text-muted-foreground">
                        {t.minPoints.toLocaleString()} pts
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex justify-between py-2 border-b border-border/50">
                        <span className="text-muted-foreground text-sm">Cashback</span>
                        <span className="font-bold text-white">{t.cashbackRate}%</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-border/50">
                        <span className="text-muted-foreground text-sm">Rakeback</span>
                        <span className="font-bold text-white">{t.rakebackRate}%</span>
                      </div>
                      <div className="pt-2 space-y-2">
                        {t.perks?.map((perk, i) => (
                          <div key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: t.color }} />
                            <span>{perk}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
