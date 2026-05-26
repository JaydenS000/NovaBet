import { useListMissions, useListAchievements, useClaimMission } from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Target, Medal, CheckCircle2, Lock, Gift, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { getListMissionsQueryKey } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

export default function Missions() {
  const { data: missions, isLoading: loadingMissions } = useListMissions();
  const { data: achievements, isLoading: loadingAchievements } = useListAchievements();
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const claimMission = useClaimMission({
    mutation: {
      onSuccess: (data) => {
        toast({
          title: "Reward Claimed!",
          description: `You received ${data.rewardAmount} ${data.rewardType}`,
        });
        queryClient.invalidateQueries({ queryKey: getListMissionsQueryKey() });
      }
    }
  });

  const getRarityColor = (rarity: string) => {
    switch(rarity.toLowerCase()) {
      case 'legendary': return 'text-yellow-400 border-yellow-400/50 bg-yellow-400/10 shadow-[0_0_15px_rgba(250,204,21,0.3)]';
      case 'epic': return 'text-purple-400 border-purple-400/50 bg-purple-400/10 shadow-[0_0_15px_rgba(192,132,252,0.3)]';
      case 'rare': return 'text-blue-400 border-blue-400/50 bg-blue-400/10 shadow-[0_0_15px_rgba(96,165,250,0.3)]';
      case 'uncommon': return 'text-green-400 border-green-400/50 bg-green-400/10 shadow-[0_0_15px_rgba(74,222,128,0.3)]';
      default: return 'text-gray-400 border-gray-400/50 bg-gray-400/10';
    }
  };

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
        
        <Tabs defaultValue="missions" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2 bg-sidebar border border-border p-1 rounded-lg">
            <TabsTrigger value="missions" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary rounded-md">
              Daily Missions
            </TabsTrigger>
            <TabsTrigger value="achievements" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary rounded-md">
              Achievements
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
                {missions?.map(mission => (
                  <Card key={mission.id} className="bg-card border-border hover:border-primary/30 transition-all overflow-hidden flex flex-col">
                    <CardContent className="p-6 flex flex-col h-full gap-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <h3 className="font-bold text-lg text-white mb-1">{mission.name}</h3>
                          <p className="text-sm text-muted-foreground">{mission.description}</p>
                        </div>
                        <div className="w-12 h-12 rounded-full bg-background border border-border flex items-center justify-center flex-shrink-0 text-2xl">
                          {mission.icon || '🎯'}
                        </div>
                      </div>
                      
                      <div className="mt-auto space-y-3">
                        <div className="flex justify-between text-sm font-mono">
                          <span className="text-muted-foreground">Progress</span>
                          <span className="text-white font-bold">{mission.progress} / {mission.target}</span>
                        </div>
                        <Progress value={(mission.progress / mission.target) * 100} className="h-2 bg-background [&>div]:bg-primary" />
                        
                        <div className="flex items-center justify-between pt-2">
                          <div className="flex items-center gap-2 text-sm">
                            <Gift className="w-4 h-4 text-secondary" />
                            <span className="font-bold text-white">{mission.rewardAmount} <span className="uppercase text-muted-foreground text-xs">{mission.rewardType}</span></span>
                          </div>
                          
                          {mission.status === 'completed' ? (
                            <Button size="sm" variant="outline" className="border-primary text-primary" disabled>
                              <CheckCircle2 className="w-4 h-4 mr-2" /> Claimed
                            </Button>
                          ) : mission.progress >= mission.target ? (
                            <Button 
                              size="sm" 
                              className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_0_10px_rgba(20,200,100,0.4)]"
                              onClick={() => claimMission.mutate({ id: mission.id })}
                              disabled={claimMission.isPending}
                            >
                              {claimMission.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Claim Reward"}
                            </Button>
                          ) : (
                            <Button size="sm" variant="secondary" className="bg-sidebar" disabled>
                              In Progress
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="achievements" className="mt-6">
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
                        : 'border-border/50 opacity-60 grayscale'
                    }`}
                  >
                    <CardContent className="p-6 text-center space-y-4">
                      <div className="mx-auto w-16 h-16 rounded-full bg-background flex items-center justify-center text-3xl border border-current shadow-inner relative">
                        {achievement.icon || '🏆'}
                        {!achievement.unlocked && (
                          <div className="absolute inset-0 bg-background/80 rounded-full flex items-center justify-center backdrop-blur-sm">
                            <Lock className="w-6 h-6 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                      
                      <div>
                        <Badge variant="outline" className="mb-2 uppercase text-[10px] tracking-widest bg-background/50 border-current">
                          {achievement.rarity}
                        </Badge>
                        <h3 className="font-bold text-white">{achievement.name}</h3>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2 min-h-[32px]">{achievement.description}</p>
                      </div>
                      
                      {achievement.unlocked && (
                        <div className="pt-2 border-t border-border/30 flex justify-between items-center text-xs">
                          <span className="text-muted-foreground">Unlocked</span>
                          <span className="font-mono text-white">{new Date(achievement.unlockedAt!).toLocaleDateString()}</span>
                        </div>
                      )}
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
