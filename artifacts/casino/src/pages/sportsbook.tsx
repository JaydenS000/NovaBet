import { useState } from "react";
import { useListSports, useListEvents } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MainLayout } from "@/components/layout/main-layout";
import { Link } from "wouter";
import { Trophy, Clock, PlayCircle, Loader2 } from "lucide-react";
import { useBetSlip } from "@/lib/bet-slip";

export default function Sportsbook() {
  const [activeSport, setActiveSport] = useState<string>("all");
  
  const { data: sports, isLoading: loadingSports } = useListSports();
  const { data: eventsData, isLoading: loadingEvents } = useListEvents({
    sport: activeSport === "all" ? undefined : activeSport,
    limit: 20
  });

  const { addLeg, legs } = useBetSlip();

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-white uppercase italic flex items-center gap-3">
              <Trophy className="text-primary w-8 h-8" />
              Sportsbook
            </h1>
            <p className="text-muted-foreground mt-1">Bet on live and upcoming events</p>
          </div>
        </div>

        {/* Sports Filter */}
        <div className="bg-card border border-border p-1 rounded-xl shadow-lg">
          <Tabs value={activeSport} onValueChange={setActiveSport}>
            <TabsList className="w-full justify-start overflow-x-auto bg-transparent border-none">
              <TabsTrigger value="all" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
                All Sports
              </TabsTrigger>
              {sports?.map(sport => (
                <TabsTrigger 
                  key={sport.slug} 
                  value={sport.slug}
                  className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
                >
                  <span className="flex items-center gap-2">
                    {sport.name}
                    <Badge variant="secondary" className="ml-1 bg-background text-muted-foreground text-xs px-1.5 py-0">
                      {sport.eventCount}
                    </Badge>
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {/* Events Grid */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <PlayCircle className="w-5 h-5 text-secondary" />
            Featured Events
          </h2>
          
          {loadingEvents ? (
            <div className="h-40 flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {eventsData?.events.map(event => (
                <Card key={event.id} className="bg-card hover:bg-card/80 border-border hover:border-primary/50 transition-all hover-elevate">
                  <CardContent className="p-0">
                    <div className="p-4 border-b border-border/50 flex justify-between items-center">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Trophy className="w-4 h-4" />
                        <span>{event.sport}</span>
                        <span>•</span>
                        <span>{event.leagueName}</span>
                      </div>
                      {event.status === "live" ? (
                        <Badge variant="destructive" className="bg-destructive/20 text-destructive border-none animate-pulse">
                          LIVE {event.minute ? `${event.minute}'` : ''}
                        </Badge>
                      ) : (
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Clock className="w-4 h-4" />
                          <span>{new Date(event.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      )}
                    </div>
                    
                    <Link href={`/sportsbook/${event.id}`}>
                      <div className="p-6 cursor-pointer group">
                        <div className="flex justify-between items-center mb-6">
                          <div className="flex-1 text-right">
                            <div className="font-bold text-lg text-white group-hover:text-primary transition-colors">{event.homeTeam}</div>
                          </div>
                          
                          <div className="px-6 flex flex-col items-center justify-center font-mono">
                            {event.status === "live" ? (
                              <div className="text-2xl font-bold text-white tracking-widest bg-background/50 px-4 py-2 rounded-lg border border-border">
                                {event.homeScore} - {event.awayScore}
                              </div>
                            ) : (
                              <div className="text-xl font-bold text-muted-foreground">VS</div>
                            )}
                          </div>
                          
                          <div className="flex-1 text-left">
                            <div className="font-bold text-lg text-white group-hover:text-primary transition-colors">{event.awayTeam}</div>
                          </div>
                        </div>
                      </div>
                    </Link>

                    {event.mainMarket && (
                      <div className="p-4 bg-background/50 flex gap-2 justify-between items-center rounded-b-xl">
                        {event.mainMarket.selections.map(selection => {
                          const isSelected = legs.some(l => l.selectionId === selection.id);
                          return (
                            <Button 
                              key={selection.id}
                              variant={isSelected ? "default" : "outline"}
                              className={`flex-1 flex justify-between items-center h-12 font-mono ${isSelected ? 'shadow-[0_0_10px_rgba(20,200,100,0.5)]' : 'border-border hover:border-primary/50'}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!isSelected) {
                                  addLeg({
                                    selectionId: selection.id,
                                    odds: selection.odds,
                                    eventName: `${event.homeTeam} vs ${event.awayTeam}`,
                                    selectionName: selection.name,
                                    marketName: event.mainMarket!.name
                                  });
                                }
                              }}
                            >
                              <span className="text-muted-foreground font-sans text-xs uppercase tracking-wider">{selection.name}</span>
                              <span className="font-bold text-white">{selection.odds.toFixed(2)}</span>
                            </Button>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
              
              {eventsData?.events.length === 0 && (
                <div className="col-span-full py-12 text-center text-muted-foreground bg-card rounded-xl border border-border">
                  No events found for this sport.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
