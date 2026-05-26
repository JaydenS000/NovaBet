import { useListMissions, useListAchievements, useClaimMission } from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Target, Medal, CheckCircle2, Lock, Gift, Loader2, Clock, Zap, MessageSquare, Trophy, Gamepad2, TrendingUp, Flame } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { getListMissionsQueryKey } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";

function useCountdown(expiresAt: string | null | undefined) {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    if (!expiresAt) return;
    const update = () => {
      const diff = new Date(expiresAt).getTime() - Date.now();
      if (diff <= 0) { setTimeLeft("Expired"); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${h}h ${m}m ${s}s`);
    };
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [expiresAt]);

  return timeLeft;
}

function MissionCountdown({ expiresAt }: { expiresAt: string | null | undefined }) {
  const timeLeft = useCountdown(expiresAt);
  if (!timeLeft || timeLeft === "Expired") return null;
  return (
    <div className="flex items-center gap-1 text-xs text-muted-foreground font-mono">
      <Clock className="w-3 h-3" />
      <span>{timeLeft}</span>
    </div>
  );
}

function getMissionIcon(type: string) {
  switch (type) {
    case "play_games": return <Gamepad2 className="w-5 h-5 text-primary" />;
    case "win_streak": return <Flame className="w-5 h-5 text-orange-400" />;
    case "wager_total": return <TrendingUp className="w-5 h-5 text-blue-400" />;
    case "place_bet": return <Trophy className="w-5 h-5 text-yellow-400" />;
    case "chat_messages": return <MessageSquare className="w-5 h-5 text-green-400" />;
    default: return <Zap className="w-5 h-5 text-primary" />;
  }
}

export default function Missions() {
  const { data: missions, isLoading: loadingMissions } = useListMissions({
    query: { queryKey: getListMissionsQueryKey(), refetchInterval: 30_000 }
  });
  const { data: achievements, isLoading: loadingAchievements } = useListAchievements();

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const claimMission = useClaimMission({
    mutation: {
      onSuccess: (data) => {
        toast({
          title: "Reward Claimed!",
          description: `You received $${data.rewardAmount} ${data.rewardType === "cash" ? "cash" : "bonus"}!`,
        });
        queryClient.invalidateQueries({ queryKey: getListMissionsQueryKey() });
      },
      onError: () => {
        toast({ title: "Claim Failed", description: "Could not claim reward. Try again.", variant: "destructive" });
      }
    }
  });

  const getRarityColor = (rarity: string) => {
    switch (rarity.toLowerCase()) {
      case 'legendary': return 'text-yellow-400 border-yellow-400/50 bg-yellow-400/10 shadow-[0_0_15px_rgba(250,204,21,0.3)]';
      case 'epic': return 'text-purple-400 border-purple-400/50 bg-purple-400/10 shadow-[0_0_15px_rgba(192,132,252,0.3)]';
      case 'rare': return 'text-blue-400 border-blue-400/50 bg-blue-400/10 shadow-[0_0_15px_rgba(96,165,250,0.3)]';
      case 'uncommon': return 'text-green-400 border-green-400/50 bg-green-400/10 shadow-[0_0_15px_rgba(74,222,128,0.3)]';
      default: return 'text-gray-400 border-gray-400/50 bg-gray-400/10';
    }
  };

  const completedCount = missions?.filter(m => m.status === "completed" || m.status === "claimed").length ?? 0;
  const claimedCount = missions?.filter(m => m.status === "claimed").length ?? 0;
  const totalMissions = missions?.length ?? 0;
  const readyToClaim = missions?.filter(m => m.status === "completed").length ?? 0;
  const totalRewardAvailable = missions
    ?.filter(m => m.status === "completed")
    .reduce((sum, m) => sum + m.rewardAmount, 0) ?? 0;

  const unlockedCount = achievements?.filter(a => a.unlocked).length ?? 0;

  return (
    <MainLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-white uppercase italic flex items-center gap-3">
            <Target className="text-primary w-8 h-8" />
            Missions & Rewards
          </h1>
          <p className="text-muted-foreground mt-1">Complete tasks to earn exclusive rewards and unlock achievements.</p>
        </div>

        {missions && missions.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-card border border-border rounded-xl p-4 text-center">
              <div className="text-2xl font-black text-white">{completedCount}/{totalMissions}</div>
              <div className="text-xs text-muted-foreground mt-1">Completed Today</div>
            </div>
            <div className={`bg-card border rounded-xl p-4 text-center transition-all ${readyToClaim > 0 ? 'border-primary/50 shadow-[0_0_15px_rgba(59,130,246,0.15)]' : 'border-border'}`}>
              <div className={`text-2xl font-black ${readyToClaim > 0 ? 'text-primary' : 'text-white'}`}>{readyToClaim}</div>
              <div className="text-xs text-muted-foreground mt-1">Ready to Claim</div>
            </div>
            <div className="bg-card border border-border rounded-xl p-4 text-center">
              <div className="text-2xl font-black text-white">{claimedCount}</div>
              <div className="text-xs text-muted-foreground mt-1">Claimed Today</div>
            </div>
            <div className="bg-card border border-border rounded-xl p-4 text-center">
              <div className="text-2xl font-black text-secondary">${totalRewardAvailable.toFixed(2)}</div>
              <div className="text-xs text-muted-foreground mt-1">Available Rewards</div>
            </div>
          </div>
        )}

        <Tabs defaultValue="missions" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2 bg-sidebar border border-border p-1 rounded-lg">
            <TabsTrigger value="missions" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary rounded-md">
              Daily Missions {readyToClaim > 0 && (
                <span className="ml-2 bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">{readyToClaim}</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="achievements" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary rounded-md">
              Achievements {unlockedCount > 0 && (
                <span className="ml-2 bg-yellow-500/20 text-yellow-400 text-[10px] font-bold px-1.5 py-0.5 rounded-full">{unlockedCount}</span>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="missions" className="mt-6 space-y-4">
            {loadingMissions ? (
              <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
            ) : missions?.length === 0 ? (
              <div className="text-center py-12 bg-card rounded-xl border border-border text-muted-foreground">
                No active missions right now.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {missions?.map(mission => {
                  const isClaimed = mission.status === "claimed";
                  const isReadyToClaim = !isClaimed && mission.progress >= mission.target;
                  const progressPct = Math.min((mission.progress / mission.target) * 100, 100);

                  return (
                    <Card
                      key={mission.id}
                      className={`bg-card border transition-all overflow-hidden flex flex-col ${
                        isReadyToClaim
                          ? 'border-primary/50 shadow-[0_0_20px_rgba(59,130,246,0.15)]'
                          : isClaimed
                          ? 'border-border/40 opacity-60'
                          : 'border-border hover:border-primary/30'
                      }`}
                    >
                      <CardContent className="p-5 flex flex-col h-full gap-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-background border border-border flex items-center justify-center flex-shrink-0">
                              {getMissionIcon(mission.type)}
                            </div>
                            <div className="min-w-0">
                              <h3 className="font-bold text-white leading-tight truncate">{mission.name}</h3>
                              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{mission.description}</p>
                            </div>
                          </div>
                          <div className="text-2xl flex-shrink-0">{mission.icon || '🎯'}</div>
                        </div>

                        <div className="space-y-2">
                          <div className="flex justify-between text-xs font-mono">
                            <span className="text-muted-foreground">Progress</span>
                            <span className={`font-bold ${progressPct >= 100 ? 'text-primary' : 'text-white'}`}>
                              {mission.progress} / {mission.target}
                            </span>
                          </div>
                          <div className="relative">
                            <Progress
                              value={progressPct}
                              className="h-2.5 bg-background border border-border/50 [&>div]:bg-primary [&>div]:transition-all"
                            />
                            {progressPct >= 100 && (
                              <div className="absolute inset-0 rounded-full bg-primary/20 animate-pulse" />
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-1.5 text-sm">
                              <Gift className="w-3.5 h-3.5 text-secondary" />
                              <span className="font-bold text-white">${mission.rewardAmount}</span>
                              <span className="uppercase text-muted-foreground text-xs">{mission.rewardType}</span>
                            </div>
                            <MissionCountdown expiresAt={mission.expiresAt?.toString()} />
                          </div>

                          {isClaimed ? (
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <CheckCircle2 className="w-4 h-4 text-primary" />
                              <span>Claimed</span>
                            </div>
                          ) : isReadyToClaim ? (
                            <Button
                              size="sm"
                              className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_0_12px_rgba(59,130,246,0.4)] font-bold"
                              onClick={() => claimMission.mutate({ id: mission.id })}
                              disabled={claimMission.isPending}
                            >
                              {claimMission.isPending
                                ? <Loader2 className="w-4 h-4 animate-spin" />
                                : <><Gift className="w-3.5 h-3.5 mr-1.5" />Claim</>
                              }
                            </Button>
                          ) : (
                            <div className="text-xs text-muted-foreground font-mono bg-background border border-border px-2 py-1 rounded-md">
                              {progressPct === 0 ? "Not started" : `${Math.round(progressPct)}%`}
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            <div className="bg-card border border-border rounded-xl p-5">
              <h3 className="font-bold text-white mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" />
                How Daily Missions Work
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-muted-foreground">
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs flex-shrink-0">1</div>
                  <p>Missions reset every 24 hours. Complete them before the timer runs out.</p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs flex-shrink-0">2</div>
                  <p>Progress is tracked automatically as you play games, chat, and place bets.</p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs flex-shrink-0">3</div>
                  <p>Rewards are added to your wallet instantly when you claim a completed mission.</p>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="achievements" className="mt-6 space-y-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{unlockedCount} of {achievements?.length ?? 0} achievements unlocked</p>
              {achievements && achievements.length > 0 && (
                <div className="w-48">
                  <Progress value={(unlockedCount / achievements.length) * 100} className="h-2 bg-background [&>div]:bg-yellow-500" />
                </div>
              )}
            </div>

            {loadingAchievements ? (
              <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {achievements?.map(achievement => (
                  <Card
                    key={achievement.id}
                    className={`bg-card border transition-all ${
                      achievement.unlocked
                        ? getRarityColor(achievement.rarity)
                        : 'border-border/50 opacity-50 grayscale'
                    }`}
                  >
                    <CardContent className="p-5 text-center space-y-3">
                      <div className="mx-auto w-16 h-16 rounded-full bg-background flex items-center justify-center text-3xl border border-current shadow-inner relative">
                        {achievement.icon || '🏆'}
                        {!achievement.unlocked && (
                          <div className="absolute inset-0 bg-background/80 rounded-full flex items-center justify-center backdrop-blur-sm">
                            <Lock className="w-5 h-5 text-muted-foreground" />
                          </div>
                        )}
                      </div>

                      <div>
                        <Badge variant="outline" className="mb-2 uppercase text-[10px] tracking-widest bg-background/50 border-current">
                          {achievement.rarity}
                        </Badge>
                        <h3 className="font-bold text-white text-sm">{achievement.name}</h3>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2 min-h-[32px]">{achievement.description}</p>
                      </div>

                      <div className="pt-2 border-t border-border/30 flex justify-between items-center text-xs">
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Medal className="w-3 h-3" />
                          <span>{achievement.xpReward} XP</span>
                        </div>
                        {achievement.unlocked ? (
                          <span className="font-mono text-white">{new Date(achievement.unlockedAt!).toLocaleDateString()}</span>
                        ) : (
                          <span className="text-muted-foreground/60">Locked</span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
