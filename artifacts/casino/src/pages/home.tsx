import { useEffect, useState } from "react";
import { Link } from "wouter";
import { 
  useListGames, 
  useGetFeaturedGames, 
  useGetLiveFeed,
  getGetLiveFeedQueryKey
} from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Play } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

function LiveFeedTicker() {
  const { data: feed = [] } = useGetLiveFeed(
    { 
      query: { 
        queryKey: getGetLiveFeedQueryKey(),
        refetchInterval: 5000 
      } 
    }
  );

  if (!feed.length) return null;

  return (
    <div className="w-full bg-sidebar border-y border-border py-2 overflow-hidden relative">
      <div className="flex gap-8 whitespace-nowrap animate-[marquee_30s_linear_infinite]">
        {[...feed, ...feed].map((item, i) => (
          <div key={`${item.id}-${i}`} className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">{item.username}</span>
            <span className="text-muted-foreground">won</span>
            <span className="text-primary font-bold">${item.winAmount.toFixed(2)}</span>
            <span className="text-muted-foreground">in</span>
            <span className="text-white">{item.gameName}</span>
            <span className="text-accent bg-accent/10 px-1 rounded text-xs ml-1">{item.multiplier}x</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  
  const { data: featured = [] } = useGetFeaturedGames();
  const { data: gamesData } = useListGames(
    { category: activeCategory !== "all" ? activeCategory : undefined, limit: 20 }
  );

  const categories = [
    { id: "all", name: "All Games" },
    { id: "slots", name: "Slots" },
    { id: "originals", name: "Nova Originals" },
    { id: "live", name: "Live Casino" }
  ];

  return (
    <MainLayout>
      <div className="flex flex-col gap-6 p-4 md:p-8">
        <LiveFeedTicker />

        {/* Featured Hero */}
        {featured.length > 0 && (
          <div className="relative rounded-2xl overflow-hidden h-64 md:h-80 bg-sidebar border border-border">
            <div className="absolute inset-0 bg-gradient-to-r from-background to-transparent z-10" />
            <img 
              src={featured[0].imageUrl || `/images/${featured[0].category.toLowerCase()}.png`} 
              alt={featured[0].name}
              className="w-full h-full object-cover opacity-50 mix-blend-overlay"
            />
            <div className="absolute inset-0 z-20 p-8 flex flex-col justify-end">
              <span className="text-accent font-bold tracking-widest uppercase text-sm mb-2">Featured Game</span>
              <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">{featured[0].name}</h2>
              <Link href={`/games/${featured[0].id}`}>
                <Button size="lg" className="w-fit bg-primary text-primary-foreground hover:bg-primary/90 hover-elevate">
                  <Play className="w-5 h-5 mr-2 fill-current" />
                  Play Now
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Categories */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          {categories.map(cat => (
            <Button
              key={cat.id}
              variant={activeCategory === cat.id ? "default" : "outline"}
              onClick={() => setActiveCategory(cat.id)}
              className={activeCategory === cat.id ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground border-border hover:text-white"}
            >
              {cat.name}
            </Button>
          ))}
        </div>

        {/* Game Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {gamesData?.games.map((game) => {
            // Determine image path based on category if imageUrl is missing/placeholder
            const imagePath = game.imageUrl?.startsWith('http') ? game.imageUrl : `/images/${game.category.toLowerCase() === 'crash' || game.category.toLowerCase() === 'mines' || game.category.toLowerCase() === 'dice' || game.category.toLowerCase() === 'roulette' ? game.category.toLowerCase() : 'slots'}.png`;
            
            return (
              <Link key={game.id} href={`/games/${game.id}`}>
                <Card className="bg-card border-border overflow-hidden hover-elevate-2 transition-transform duration-300 cursor-pointer group">
                  <div className="relative aspect-square">
                    <img 
                      src={imagePath} 
                      alt={game.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/images/slots.png';
                      }}
                    />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-primary/90 flex items-center justify-center transform scale-50 group-hover:scale-100 transition-transform duration-300">
                        <Play className="w-6 h-6 text-primary-foreground fill-current ml-1" />
                      </div>
                    </div>
                  </div>
                  <CardContent className="p-3">
                    <h3 className="font-semibold text-white truncate">{game.name}</h3>
                    <p className="text-xs text-muted-foreground">{game.provider}</p>
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>
      </div>
    </MainLayout>
  );
}
