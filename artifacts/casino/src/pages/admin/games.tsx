import { AdminLayout } from "@/components/layout/admin-layout";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { 
  useGetGameStats, 
  getGetGameStatsQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend
} from "recharts";

export default function AdminGames() {
  const { data: stats = [], isLoading } = useGetGameStats({
    query: { queryKey: getGetGameStatsQueryKey() }
  });

  // Take top 10 by wagered for chart
  const chartData = [...stats].sort((a, b) => b.totalWagered - a.totalWagered).slice(0, 10);

  return (
    <ProtectedRoute adminOnly>
      <AdminLayout>
        <div className="flex flex-col gap-6">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-white">Game Performance</h1>
          </div>

          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Top Games: Wagered vs Paid Out</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[400px] w-full">
                {isLoading ? (
                  <div className="h-full flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
                ) : chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis 
                        dataKey="gameName" 
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        angle={-45}
                        textAnchor="end"
                      />
                      <YAxis 
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                      />
                      <Tooltip
                        contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--card-foreground))' }}
                        cursor={{ fill: 'hsl(var(--muted))', opacity: 0.4 }}
                        formatter={(value: number) => [`$${value.toLocaleString(undefined, {minimumFractionDigits: 2})}`, undefined]}
                      />
                      <Legend wrapperStyle={{ paddingTop: '20px' }} />
                      <Bar dataKey="totalWagered" name="Total Wagered" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="totalPaidOut" name="Total Paid Out" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground">No data available</div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>All Games Analytics</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                {isLoading ? (
                  <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
                ) : (
                  <Table>
                    <TableHeader className="bg-sidebar">
                      <TableRow className="border-border">
                        <TableHead>Game</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead className="text-right">Play Count</TableHead>
                        <TableHead className="text-right">Total Wagered</TableHead>
                        <TableHead className="text-right">Total Paid Out</TableHead>
                        <TableHead className="text-right">GGR</TableHead>
                        <TableHead className="text-right">Actual RTP</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {stats.map((s) => (
                        <TableRow key={s.gameId} className="border-border hover:bg-muted/50">
                          <TableCell className="font-medium text-white">{s.gameName}</TableCell>
                          <TableCell className="capitalize text-muted-foreground">{s.category}</TableCell>
                          <TableCell className="text-right">{s.playCount.toLocaleString()}</TableCell>
                          <TableCell className="text-right font-mono text-muted-foreground">
                            ${s.totalWagered.toLocaleString(undefined, {minimumFractionDigits: 2})}
                          </TableCell>
                          <TableCell className="text-right font-mono text-muted-foreground">
                            ${s.totalPaidOut.toLocaleString(undefined, {minimumFractionDigits: 2})}
                          </TableCell>
                          <TableCell className="text-right font-mono font-medium text-primary">
                            ${s.ggr.toLocaleString(undefined, {minimumFractionDigits: 2})}
                          </TableCell>
                          <TableCell className="text-right font-bold text-white">
                            {s.rtp.toFixed(2)}%
                          </TableCell>
                        </TableRow>
                      ))}
                      {stats.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center p-8 text-muted-foreground">
                            No game statistics available.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </AdminLayout>
    </ProtectedRoute>
  );
}
