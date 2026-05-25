import { useState } from "react";
import { MainLayout } from "@/components/layout/main-layout";
import { 
  useGetLeaderboard, 
  getGetLeaderboardQueryKey,
  GetLeaderboardPeriod 
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Trophy, Loader2, Medal, Crown } from "lucide-react";

export default function Leaderboard() {
  const [period, setPeriod] = useState<GetLeaderboardPeriod>('weekly');

  const { data: entries = [], isLoading } = useGetLeaderboard(
    { period },
    { query: { queryKey: getGetLeaderboardQueryKey({ period }) } }
  );

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1: return "text-yellow-400 bg-yellow-400/10";
      case 2: return "text-gray-300 bg-gray-300/10";
      case 3: return "text-amber-600 bg-amber-600/10";
      default: return "text-muted-foreground bg-muted";
    }
  };

  const getRankIcon = (rank: number) => {
    if (rank <= 3) {
      return <Medal className="w-5 h-5 mx-auto" />;
    }
    return rank;
  };

  return (
    <MainLayout>
      <div className="flex flex-col gap-6 p-4 md:p-8 max-w-5xl mx-auto">
        
        <div className="text-center space-y-4 mb-4">
          <div className="w-16 h-16 bg-primary/20 rounded-2xl flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(var(--primary),0.3)]">
            <Trophy className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-3xl md:text-5xl font-bold text-white tracking-tight">Leaderboard</h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Compete against other players for massive rewards. The highest wagers take the top spots.
          </p>
        </div>

        <div className="flex justify-center mb-6">
          <Tabs value={period} onValueChange={(v) => setPeriod(v as GetLeaderboardPeriod)} className="w-full max-w-md">
            <TabsList className="grid w-full grid-cols-4 bg-card border border-border h-12">
              <TabsTrigger value="daily" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Daily</TabsTrigger>
              <TabsTrigger value="weekly" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Weekly</TabsTrigger>
              <TabsTrigger value="monthly" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Monthly</TabsTrigger>
              <TabsTrigger value="alltime" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">All Time</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Top 3 Podium */}
        {!isLoading && entries.length >= 3 && (
          <div className="flex justify-center items-end gap-2 md:gap-6 mb-8 h-64">
            {/* Rank 2 */}
            <div className="flex flex-col items-center w-24 md:w-32 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-100">
              <Avatar className="w-12 h-12 md:w-16 md:h-16 border-4 border-gray-300 mb-2 shadow-[0_0_15px_rgba(209,213,219,0.3)] z-10 bg-card">
                <AvatarImage src={entries[1].avatarUrl || ""} />
                <AvatarFallback>{entries[1].username.substring(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="text-white font-bold text-sm truncate w-full text-center">{entries[1].username}</span>
              <span className="text-xs text-muted-foreground mb-2">${(entries[1].wagered / 1000).toFixed(1)}k</span>
              <div className="w-full h-32 bg-gradient-to-t from-sidebar to-sidebar-accent/50 rounded-t-lg border-t border-x border-gray-300/30 flex items-start justify-center pt-4">
                <span className="text-2xl font-black text-gray-300">2</span>
              </div>
            </div>

            {/* Rank 1 */}
            <div className="flex flex-col items-center w-28 md:w-40 animate-in fade-in slide-in-from-bottom-12 duration-700 z-10">
              <div className="relative">
                <Crown className="w-8 h-8 text-yellow-400 absolute -top-8 left-1/2 -translate-x-1/2 drop-shadow-md" />
                <Avatar className="w-16 h-16 md:w-20 md:h-20 border-4 border-yellow-400 mb-2 shadow-[0_0_30px_rgba(250,204,21,0.4)] bg-card">
                  <AvatarImage src={entries[0].avatarUrl || ""} />
                  <AvatarFallback>{entries[0].username.substring(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
              </div>
              <span className="text-white font-bold text-base truncate w-full text-center">{entries[0].username}</span>
              <span className="text-sm text-yellow-400 font-bold mb-2">${(entries[0].wagered / 1000).toFixed(1)}k</span>
              <div className="w-full h-40 bg-gradient-to-t from-sidebar to-sidebar-accent border-t border-x border-yellow-400/50 rounded-t-lg shadow-[0_-5px_20px_rgba(250,204,21,0.1)] flex items-start justify-center pt-4">
                <span className="text-4xl font-black text-yellow-400 drop-shadow-md">1</span>
              </div>
            </div>

            {/* Rank 3 */}
            <div className="flex flex-col items-center w-24 md:w-32 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200">
              <Avatar className="w-12 h-12 md:w-16 md:h-16 border-4 border-amber-600 mb-2 shadow-[0_0_15px_rgba(217,119,6,0.3)] z-10 bg-card">
                <AvatarImage src={entries[2].avatarUrl || ""} />
                <AvatarFallback>{entries[2].username.substring(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="text-white font-bold text-sm truncate w-full text-center">{entries[2].username}</span>
              <span className="text-xs text-muted-foreground mb-2">${(entries[2].wagered / 1000).toFixed(1)}k</span>
              <div className="w-full h-24 bg-gradient-to-t from-sidebar to-sidebar-accent/30 rounded-t-lg border-t border-x border-amber-600/30 flex items-start justify-center pt-4">
                <span className="text-2xl font-black text-amber-600">3</span>
              </div>
            </div>
          </div>
        )}

        <Card className="bg-card border-border overflow-hidden">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
            ) : (
              <Table>
                <TableHeader className="bg-sidebar">
                  <TableRow className="border-border hover:bg-transparent">
                    <TableHead className="w-20 text-center">Rank</TableHead>
                    <TableHead>Player</TableHead>
                    <TableHead className="text-right">Wagered</TableHead>
                    <TableHead className="text-right hidden md:table-cell">Profit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.map((entry) => (
                    <TableRow key={entry.rank} className="border-border hover:bg-muted/50 transition-colors">
                      <TableCell className="text-center">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold mx-auto ${getRankColor(entry.rank)}`}>
                          {getRankIcon(entry.rank)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="w-8 h-8 border border-border">
                            <AvatarImage src={entry.avatarUrl || ""} />
                            <AvatarFallback className="text-xs">{entry.username.substring(0, 2).toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <span className="font-medium text-white">{entry.username}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold text-primary">
                        ${entry.wagered.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="text-right hidden md:table-cell">
                        {entry.profit !== undefined ? (
                          <span className={`font-mono font-medium ${entry.profit > 0 ? 'text-primary' : entry.profit < 0 ? 'text-destructive' : 'text-muted-foreground'}`}>
                            {entry.profit > 0 ? '+' : ''}${entry.profit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        ) : '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                  {entries.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center p-8 text-muted-foreground">
                        No leaderboard data available for this period.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
