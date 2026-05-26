import { useParams } from "wouter";
import { useGetEvent, getGetEventQueryKey } from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Loader2, Clock, Trophy } from "lucide-react";
import { Link } from "wouter";
import { useBetSlip } from "@/lib/bet-slip";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export default function EventDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0");
  
  const { data: event, isLoading } = useGetEvent(id, {
    query: { enabled: !!id, queryKey: getGetEventQueryKey(id) }
  });
  
  const { addLeg, legs } = useBetSlip();

  if (isLoading) {
    return (
      <MainLayout>
        <div className="h-64 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  if (!event) {
    return (
      <MainLayout>
        <div className="text-center py-12">Event not found</div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        <Link href="/sportsbook" className="inline-flex items-center text-sm text-muted-foreground hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Sportsbook
        </Link>
        
        {/* Match Header */}
        <div className="bg-card border border-border rounded-xl shadow-lg overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-secondary/10 pointer-events-none" />
          
          <div className="relative z-10 p-6 md:p-10">
            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground mb-6 uppercase tracking-widest font-semibold">
              <Trophy className="w-4 h-4 text-primary" />
              {event.sport} • {event.leagueName}
            </div>
            
            <div className="flex flex-col md:flex-row justify-between items-center gap-8">
              <div className="flex-1 text-center md:text-right">
                <h2 className="text-3xl md:text-5xl font-black text-white italic">{event.homeTeam}</h2>
              </div>
              
              <div className="flex flex-col items-center justify-center min-w-[120px]">
                {event.status === "live" ? (
                  <>
                    <Badge variant="destructive" className="bg-destructive text-destructive-foreground animate-pulse mb-3 px-3 py-1 text-xs">
                      LIVE {event.minute ? `${event.minute}'` : ''}
                    </Badge>
                    <div className="text-4xl md:text-5xl font-mono font-bold text-white bg-background/50 px-6 py-2 rounded-xl border border-border shadow-inner">
                      {event.homeScore} - {event.awayScore}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2 text-muted-foreground bg-background/50 px-4 py-2 rounded-lg border border-border mb-2">
                      <Clock className="w-4 h-4" />
                      <span className="font-mono text-sm">{new Date(event.startTime).toLocaleDateString()}</span>
                    </div>
                    <div className="text-2xl font-black text-muted-foreground italic">VS</div>
                  </>
                )}
              </div>
              
              <div className="flex-1 text-center md:text-left">
                <h2 className="text-3xl md:text-5xl font-black text-white italic">{event.awayTeam}</h2>
              </div>
            </div>
          </div>
        </div>

        {/* Markets */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              All Markets
            </h3>
            
            <Accordion type="multiple" defaultValue={event.markets.map(m => m.id.toString())} className="space-y-4">
              {event.markets.map(market => (
                <AccordionItem key={market.id} value={market.id.toString()} className="bg-card border border-border rounded-xl shadow-md overflow-hidden data-[state=open]:border-primary/30 transition-colors px-1">
                  <AccordionTrigger className="px-5 py-4 hover:no-underline hover:bg-white/5 font-bold text-white uppercase tracking-wider text-sm">
                    {market.name}
                  </AccordionTrigger>
                  <AccordionContent className="px-5 pb-5 pt-0">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                      {market.selections.map(selection => {
                        const isSelected = legs.some(l => l.selectionId === selection.id);
                        return (
                          <Button
                            key={selection.id}
                            variant={isSelected ? "default" : "outline"}
                            disabled={!market.isOpen || !selection.isActive}
                            className={`h-14 flex flex-col items-center justify-center gap-1 font-mono ${isSelected ? 'shadow-[0_0_15px_rgba(20,200,100,0.4)] bg-primary text-primary-foreground border-primary' : 'bg-background hover:bg-sidebar-accent border-border hover:border-primary/50 text-white'}`}
                            onClick={() => {
                              if (!isSelected) {
                                addLeg({
                                  selectionId: selection.id,
                                  odds: selection.odds,
                                  eventName: `${event.homeTeam} vs ${event.awayTeam}`,
                                  selectionName: selection.name,
                                  marketName: market.name
                                });
                              }
                            }}
                          >
                            <span className={`text-xs uppercase tracking-wider font-sans opacity-80 ${isSelected ? 'text-primary-foreground' : 'text-muted-foreground'}`}>{selection.name}</span>
                            <span className="font-bold text-base">{selection.odds.toFixed(2)}</span>
                          </Button>
                        );
                      })}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
          
          <div className="hidden lg:block">
            {/* Desktop bet slip placeholder (would normally render a component here) */}
            <Card className="bg-card border-border sticky top-24">
              <CardContent className="p-6 text-center text-muted-foreground">
                <div className="text-primary font-bold mb-2">Bet Slip</div>
                {legs.length > 0 ? (
                  <div>{legs.length} selections</div>
                ) : (
                  <div>Select odds to add to bet slip</div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
