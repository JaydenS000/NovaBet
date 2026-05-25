import { MainLayout } from "@/components/layout/main-layout";
import { 
  useListBonuses, 
  useGetActiveBonuses, 
  useClaimBonus,
  getListBonusesQueryKey,
  getGetActiveBonusesQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Gift, Loader2, Target, Clock, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function Bonuses() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: availableBonuses = [], isLoading: availableLoading } = useListBonuses({
    query: { queryKey: getListBonusesQueryKey() }
  });

  const { data: activeBonuses = [], isLoading: activeLoading } = useGetActiveBonuses({
    query: { queryKey: getGetActiveBonusesQueryKey() }
  });

  const claimMutation = useClaimBonus();

  const handleClaim = async (bonusId: number) => {
    try {
      await claimMutation.mutateAsync({ data: { bonusId } });
      toast({ title: "Bonus claimed!", description: "The bonus has been added to your account." });
      queryClient.invalidateQueries({ queryKey: getGetActiveBonusesQueryKey() });
    } catch (e: any) {
      toast({ title: "Failed to claim", description: e.message, variant: "destructive" });
    }
  };

  return (
    <MainLayout>
      <div className="flex flex-col gap-8 p-4 md:p-8">
        
        <div className="bg-sidebar rounded-2xl p-8 border border-border flex flex-col md:flex-row items-center gap-8 bg-gradient-to-r from-sidebar to-sidebar-accent/20">
          <div className="flex-shrink-0 w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center border-4 border-primary/30">
            <Gift className="w-12 h-12 text-primary" />
          </div>
          <div className="text-center md:text-left flex-1">
            <h1 className="text-3xl font-bold text-white mb-2">Rewards & Promotions</h1>
            <p className="text-muted-foreground max-w-xl">Claim deposit bonuses, free spins, and track your wagering progress. Boost your bankroll and extend your play.</p>
          </div>
        </div>

        {/* Active Bonuses */}
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Zap className="w-6 h-6 text-accent" /> Active Bonuses
          </h2>
          
          {activeLoading ? (
            <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
          ) : activeBonuses.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeBonuses.map(pb => {
                const progress = pb.wageringRequired > 0 ? Math.min(100, (pb.wageredAmount / pb.wageringRequired) * 100) : 100;
                
                return (
                  <Card key={pb.id} className="bg-card border-border overflow-hidden relative">
                    <div className="absolute top-0 left-0 w-1 h-full bg-accent" />
                    <CardHeader className="pb-2">
                      <CardTitle className="text-xl text-white">{pb.bonusName}</CardTitle>
                      <CardDescription className="text-accent font-medium uppercase text-xs tracking-wider">
                        Bonus Amount: ${pb.amount.toFixed(2)}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <div className="flex justify-between text-sm mb-2 text-muted-foreground">
                          <span>Wagering Progress</span>
                          <span className="text-white font-medium">{progress.toFixed(1)}%</span>
                        </div>
                        <Progress value={progress} className="h-2 bg-muted [&>div]:bg-accent" />
                        <div className="flex justify-between text-xs mt-2 text-muted-foreground">
                          <span>${pb.wageredAmount.toFixed(2)} wagered</span>
                          <span>${pb.wageringRequired.toFixed(2)} required</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card className="bg-card border-dashed border-border p-8 text-center">
              <p className="text-muted-foreground">No active bonuses. Claim one below!</p>
            </Card>
          )}
        </div>

        {/* Available Bonuses */}
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Target className="w-6 h-6 text-primary" /> Available Offers
          </h2>
          
          {availableLoading ? (
            <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
          ) : availableBonuses.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {availableBonuses.map(bonus => (
                <Card key={bonus.id} className="bg-card border-border flex flex-col hover-elevate-2 transition-transform duration-300 group">
                  <CardHeader>
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      <Gift className="w-5 h-5 text-primary" />
                    </div>
                    <CardTitle className="text-xl text-white">{bonus.name}</CardTitle>
                    <CardDescription className="h-10 line-clamp-2">{bonus.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1 space-y-4">
                    <div className="bg-background rounded-lg p-4 border border-border grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground block text-xs uppercase mb-1">Value</span>
                        <span className="font-bold text-white">
                          {bonus.type === 'deposit' ? `${bonus.value}% Match` : `$${bonus.value}`}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block text-xs uppercase mb-1">Wagering</span>
                        <span className="font-bold text-white">{bonus.wageringRequirement}x</span>
                      </div>
                      <div className="col-span-2">
                        <span className="text-muted-foreground block text-xs uppercase mb-1">Min. Deposit</span>
                        <span className="font-bold text-white">${bonus.minDeposit.toFixed(2)}</span>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Button 
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                      onClick={() => handleClaim(bonus.id)}
                      disabled={claimMutation.isPending}
                    >
                      {claimMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Claim Offer"}
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-center p-8">No offers available at this time.</p>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
