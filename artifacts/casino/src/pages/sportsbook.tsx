import { useState } from "react";
import { useListSports, useListEvents } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MainLayout } from "@/components/layout/main-layout";
import { Link } from "wouter";
import { Trophy, Clock, Loader2, TrendingUp, Radio } from "lucide-react";
import { useBetSlip } from "@/lib/bet-slip";
import { cn } from "@/lib/utils";

const SPORT_ICONS: Record<string, string> = {
  football: "⚽",
  soccer: "⚽",
  basketball: "🏀",
  tennis: "🎾",
  baseball: "⚾",
  hockey: "🏒",
  cricket: "🏏",
  rugby: "🏉",
  mma: "🥊",
  esports: "🎮",
  all: "🏆",
};

export default function Sportsbook() {
  const [activeSport, setActiveSport] = useState<string>("all");
  const [activeTab, setActiveTab] = useState<"all" | "live" | "upcoming">("all");

  const { data: sports, isLoading: loadingSports } = useListSports();
  const { data: eventsData, isLoading: loadingEvents } = useListEvents({
    sport: activeSport === "all" ? undefined : activeSport,
    status: activeTab === "all" ? undefined : activeTab,
    limit: 30,
  });

  const { addLeg, removeLeg, legs } = useBetSlip();

  const liveCount = eventsData?.events.filter(e => e.status === "live").length ?? 0;

  return (
    <MainLayout>
      <div className="space-y-5">
        {/* Page header */}
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white uppercase italic flex items-center gap-2.5">
            <Trophy className="text-primary w-6 h-6" />
            Sportsbook
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Live and upcoming sports events</p>
        </div>

        {/* Tab bar: All / Live / Upcoming */}
        <div className="flex items-center gap-1 bg-sidebar border border-border rounded-xl p-1 w-fit">
          {([
            { id: "all" as const, label: "All Events", badge: undefined as number | undefined },
            { id: "live" as const, label: "Live", badge: liveCount > 0 ? liveCount : undefined },
            { id: "upcoming" as const, label: "Upcoming", badge: undefined as number | undefined },
          ]).map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all",
                activeTab === tab.id
                  ? "bg-primary/20 text-primary"
                  : "text-muted-foreground hover:text-white"
              )}
            >
              {tab.id === "live" && <Radio className="w-3.5 h-3.5" />}
              {tab.label}
              {tab.badge !== undefined && (
                <span className="bg-destructive text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full animate-pulse">
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Sports filter */}
        {!loadingSports && sports && sports.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => setActiveSport("all")}
              className={cn(
                "flex-shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-all",
                activeSport === "all"
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border bg-sidebar text-muted-foreground hover:border-border/80 hover:text-white"
              )}
            >
              🏆 All Sports
            </button>
            {sports.map(sport => (
              <button
                key={sport.slug}
                onClick={() => setActiveSport(sport.slug)}
                className={cn(
                  "flex-shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-all",
                  activeSport === sport.slug
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-border bg-sidebar text-muted-foreground hover:border-border/80 hover:text-white"
                )}
              >
                <span>{SPORT_ICONS[sport.slug.toLowerCase()] ?? sport.icon ?? "🏆"}</span>
                <span>{sport.name}</span>
                {sport.eventCount > 0 && (
                  <span className="text-[10px] bg-background text-muted-foreground px-1.5 py-0.5 rounded-full">
                    {sport.eventCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Events grid */}
        {loadingEvents ? (
          <div className="h-48 flex items-center justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {eventsData?.events.map(event => (
              <EventCard
                key={event.id}
                event={event}
                selectedLegs={legs}
                onAddLeg={addLeg}
                onRemoveLeg={removeLeg}
              />
            ))}

            {eventsData?.events.length === 0 && (
              <div className="col-span-full py-16 text-center text-muted-foreground bg-card rounded-2xl border border-dashed border-border">
                <Trophy className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="font-medium">No events found</p>
                <p className="text-sm mt-1 opacity-60">Try a different sport or time filter</p>
              </div>
            )}
          </div>
        )}
      </div>
    </MainLayout>
  );
}

function EventCard({ event, selectedLegs, onAddLeg, onRemoveLeg }: {
  event: any;
  selectedLegs: any[];
  onAddLeg: (leg: any) => void;
  onRemoveLeg: (selectionId: number) => void;
}) {
  const isLive = event.status === "live";

  return (
    <Card className={cn(
      "bg-card border-border overflow-hidden group hover:border-primary/30 transition-all duration-150",
      isLive && "border-destructive/30"
    )}>
      <CardContent className="p-0">
        {/* Event header */}
        <div className="px-4 py-2.5 border-b border-border/60 flex justify-between items-center bg-background/30">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>{event.sport}</span>
            <span className="opacity-40">•</span>
            <span className="truncate max-w-[120px]">{event.leagueName}</span>
          </div>
          {isLive ? (
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-destructive animate-pulse" />
              <span className="text-xs font-bold text-destructive tracking-wider">
                LIVE {event.minute ? `${event.minute}'` : ''}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="w-3 h-3" />
              <span>{new Date(event.startTime).toLocaleDateString()} {new Date(event.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          )}
        </div>

        {/* Teams + score */}
        <Link href={`/sportsbook/${event.id}`}>
          <div className="px-5 py-4 cursor-pointer">
            <div className="flex justify-between items-center gap-4">
              <div className="flex-1 text-right">
                <p className="font-bold text-white text-base leading-tight group-hover:text-primary/90 transition-colors">
                  {event.homeTeam}
                </p>
              </div>

              <div className="flex-shrink-0 text-center min-w-[60px]">
                {isLive ? (
                  <div className="text-2xl font-mono font-black text-white bg-black/40 px-3 py-1.5 rounded-lg border border-border/50 tracking-widest">
                    {event.homeScore ?? 0}–{event.awayScore ?? 0}
                  </div>
                ) : (
                  <span className="text-sm font-bold text-muted-foreground tracking-widest">VS</span>
                )}
              </div>

              <div className="flex-1 text-left">
                <p className="font-bold text-white text-base leading-tight group-hover:text-primary/90 transition-colors">
                  {event.awayTeam}
                </p>
              </div>
            </div>
          </div>
        </Link>

        {/* Main market odds */}
        {event.mainMarket && event.mainMarket.isOpen && (
          <div className="px-3 pb-3 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${event.mainMarket.selections.length}, 1fr)` }}>
            {event.mainMarket.selections.map((sel: any) => {
              const isSelected = selectedLegs.some(l => l.selectionId === sel.id);
              return (
                <button
                  key={sel.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isSelected) {
                      onRemoveLeg(sel.id);
                    } else {
                      onAddLeg({
                        selectionId: sel.id,
                        odds: sel.odds,
                        eventName: `${event.homeTeam} vs ${event.awayTeam}`,
                        selectionName: sel.name,
                        marketName: event.mainMarket.name,
                      });
                    }
                  }}
                  className={cn(
                    "flex flex-col items-center justify-center py-2.5 rounded-lg border transition-all duration-150",
                    isSelected
                      ? "bg-primary/20 border-primary text-primary shadow-[0_0_12px_rgba(20,200,100,0.25)] scale-[1.02]"
                      : "bg-background/60 border-border text-muted-foreground hover:border-primary/40 hover:text-white hover:bg-background/80"
                  )}
                >
                  <span className="text-[10px] uppercase tracking-wider font-sans mb-1 opacity-70">
                    {sel.name}
                  </span>
                  <span className={cn(
                    "font-bold font-mono text-sm",
                    isSelected ? "text-primary" : "text-white"
                  )}>
                    {sel.odds.toFixed(2)}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* More markets link */}
        <Link href={`/sportsbook/${event.id}`}>
          <div className="px-4 pb-3 flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors cursor-pointer">
            <TrendingUp className="w-3 h-3" />
            <span>More markets</span>
          </div>
        </Link>
      </CardContent>
    </Card>
  );
}
