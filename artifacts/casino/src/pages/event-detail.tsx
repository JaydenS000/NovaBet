import { useParams } from "wouter";
import { useGetEvent, getGetEventQueryKey } from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Loader2, Clock, Trophy, Lock } from "lucide-react";
import { Link } from "wouter";
import { useBetSlip } from "@/lib/bet-slip";
import { BetSlipPanel } from "@/components/bet-slip/bet-slip-panel";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";

export default function EventDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0");
  
  const { data: event, isLoading } = useGetEvent(id, {
    query: { enabled: !!id, queryKey: getGetEventQueryKey(id) }
  });
  
  const { addLeg, removeLeg, legs, isOpen, setIsOpen } = useBetSlip();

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
        <div className="text-center py-12 text-muted-foreground">Event not found</div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-5">
        <Link href="/sportsbook" className="inline-flex items-center text-sm text-muted-foreground hover:text-white transition-colors gap-1.5">
          <ArrowLeft className="w-4 h-4" />
          Back to Sportsbook
        </Link>
        
        {/* Match Header */}
        <div className="bg-card border border-border rounded-2xl shadow-lg overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/8 via-transparent to-secondary/8 pointer-events-none" />
          
          <div className="relative z-10 p-6 md:p-10">
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground mb-6 uppercase tracking-widest font-semibold">
              <Trophy className="w-3.5 h-3.5 text-primary" />
              {event.sport} • {event.leagueName}
            </div>
            
            <div className="flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="flex-1 text-center md:text-right">
                <h2 className="text-2xl md:text-4xl font-black text-white italic tracking-tight">{event.homeTeam}</h2>
              </div>
              
              <div className="flex flex-col items-center justify-center min-w-[140px]">
                {event.status === "live" ? (
                  <>
                    <Badge variant="destructive" className="bg-destructive text-destructive-foreground animate-pulse mb-3 px-3 py-1 text-xs font-bold tracking-wider">
                      ● LIVE {event.minute ? `${event.minute}'` : ''}
                    </Badge>
                    <div className="text-4xl md:text-5xl font-mono font-black text-white bg-black/40 px-6 py-3 rounded-xl border border-border/50 shadow-inner tracking-widest">
                      {event.homeScore ?? 0} — {event.awayScore ?? 0}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2 text-muted-foreground bg-background/60 px-4 py-2 rounded-lg border border-border mb-2">
                      <Clock className="w-4 h-4" />
                      <span className="font-mono text-sm">{new Date(event.startTime).toLocaleDateString()} {new Date(event.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div className="text-2xl font-black text-muted-foreground italic tracking-widest">VS</div>
                  </>
                )}
              </div>
              
              <div className="flex-1 text-center md:text-left">
                <h2 className="text-2xl md:text-4xl font-black text-white italic tracking-tight">{event.awayTeam}</h2>
              </div>
            </div>
          </div>
        </div>

        {/* Markets + Bet Slip */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Markets */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-base font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <span className="w-1 h-5 bg-primary rounded-full inline-block" />
              Betting Markets
            </h3>
            
            <Accordion type="multiple" defaultValue={event.markets.slice(0, 3).map(m => m.id.toString())} className="space-y-3">
              {event.markets.map(market => (
                <AccordionItem
                  key={market.id}
                  value={market.id.toString()}
                  className="bg-card border border-border rounded-xl overflow-hidden data-[state=open]:border-border/80 transition-colors"
                >
                  <AccordionTrigger className="px-5 py-3.5 hover:no-underline hover:bg-white/5 font-semibold text-white text-sm uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      {!market.isOpen && <Lock className="w-3.5 h-3.5 text-muted-foreground" />}
                      {market.name}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-5 pb-5 pt-1">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-1">
                      {market.selections.map(selection => {
                        const isSelected = legs.some(l => l.selectionId === selection.id);
                        return (
                          <Button
                            key={selection.id}
                            variant="outline"
                            disabled={!market.isOpen || !selection.isActive}
                            onClick={() => {
                              if (isSelected) {
                                removeLeg(selection.id);
                              } else {
                                addLeg({
                                  selectionId: selection.id,
                                  odds: selection.odds,
                                  eventName: `${event.homeTeam} vs ${event.awayTeam}`,
                                  selectionName: selection.name,
                                  marketName: market.name
                                });
                              }
                            }}
                            className={cn(
                              "h-16 flex flex-col items-center justify-center gap-1 transition-all duration-150",
                              isSelected
                                ? "bg-primary/20 border-primary text-primary shadow-[0_0_15px_rgba(20,200,100,0.25)] scale-[1.02]"
                                : "bg-background/50 border-border hover:bg-sidebar-accent hover:border-primary/40 text-white hover:scale-[1.01]",
                              (!market.isOpen || !selection.isActive) && "opacity-40 cursor-not-allowed hover:scale-100"
                            )}
                          >
                            <span className={cn(
                              "text-xs uppercase tracking-wider font-sans",
                              isSelected ? "text-primary/80" : "text-muted-foreground"
                            )}>
                              {selection.name}
                            </span>
                            <span className={cn(
                              "font-bold text-lg font-mono",
                              isSelected ? "text-primary" : "text-white"
                            )}>
                              {selection.odds.toFixed(2)}
                            </span>
                          </Button>
                        );
                      })}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
          
          {/* Desktop bet slip sidebar */}
          <div className="hidden lg:block">
            <div className="sticky top-6">
              <Card className="bg-card border-border overflow-hidden">
                <BetSlipPanel />
              </Card>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
