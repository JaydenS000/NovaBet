import { AdminLayout } from "@/components/layout/admin-layout";
import { ProtectedRoute } from "@/components/auth/protected-route";
import {
  useGetAdminStats,
  useGetRevenueChart,
  useGetAdminRealtime,
  useGetHourlyRevenue,
  getGetAdminStatsQueryKey,
  getGetRevenueChartQueryKey,
  getGetAdminRealtimeQueryKey,
  getGetHourlyRevenueQueryKey,
  GetRevenueChartPeriod,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Loader2, Users, DollarSign, Activity, Gift, Zap, TrendingUp,
  ArrowDownLeft, ArrowUpRight, UserPlus, Gamepad2, Clock,
  RefreshCw, AlertCircle, CheckCircle2, Crown
} from "lucide-react";
import { useState, useEffect } from "react";
import {
  Area, AreaChart, Bar, BarChart, ComposedChart, Line,
  CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend,
} from "recharts";
import { cn } from "@/lib/utils";
import { useLocation } from "wouter";

const LIVE_REFRESH_MS = 30_000;

function LiveBadge({ lastUpdated }: { lastUpdated: Date | null }) {
  const [tick, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick(p => p + 1), 1000); return () => clearInterval(t); }, []);
  const secAgo = lastUpdated ? Math.floor((Date.now() - lastUpdated.getTime()) / 1000) : null;
  return (
    <div className="flex items-center gap-2">
      <span className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-[0_0_6px_rgba(59,130,246,0.8)]" />
      <span className="text-xs font-semibold text-primary uppercase tracking-wider">Live</span>
      {secAgo !== null && (
        <span className="text-xs text-muted-foreground">· {secAgo}s ago</span>
      )}
    </div>
  );
}

function RealtimeCard({
  icon: Icon,
  label,
  value,
  sub,
  iconColor,
  iconBg,
  trend,
}: {
  icon: React.ComponentType<any>;
  label: string;
  value: string;
  sub?: string;
  iconColor: string;
  iconBg: string;
  trend?: "up" | "down" | "neutral";
}) {
  return (
    <div className="rounded-xl border border-border/60 bg-card p-4 flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", iconBg)}>
          <Icon className={cn("w-4 h-4", iconColor)} />
        </div>
        {trend === "up" && <TrendingUp className="w-3 h-3 text-emerald-400" />}
        {trend === "down" && <TrendingUp className="w-3 h-3 text-red-400 rotate-180" />}
      </div>
      <div>
        <p className="text-2xl font-black text-white tabular-nums">{value}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
        {sub && <p className="text-[11px] text-muted-foreground/60 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-card shadow-xl px-4 py-3 text-sm">
      <p className="font-semibold text-white mb-2">{label}</p>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex items-center gap-2 py-0.5">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-muted-foreground capitalize">{p.name}:</span>
          <span className="font-semibold text-white">
            {p.dataKey === "bets" ? p.value.toLocaleString() : `$${Number(p.value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          </span>
        </div>
      ))}
    </div>
  );
};

export default function AdminDashboard() {
  const [, navigate] = useLocation();
  const [period, setPeriod] = useState<GetRevenueChartPeriod>("7d");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const { data: stats, isLoading: statsLoading } = useGetAdminStats({
    query: { queryKey: getGetAdminStatsQueryKey(), refetchInterval: LIVE_REFRESH_MS },
  });

  const { data: chartData = [], isLoading: chartLoading } = useGetRevenueChart(
    { period },
    { query: { queryKey: getGetRevenueChartQueryKey({ period }) } }
  );

  const { data: realtime, isLoading: realtimeLoading, dataUpdatedAt } = useGetAdminRealtime({
    query: {
      queryKey: getGetAdminRealtimeQueryKey(),
      refetchInterval: LIVE_REFRESH_MS,
    },
  });

  useEffect(() => {
    if (dataUpdatedAt) setLastUpdated(new Date(dataUpdatedAt));
  }, [dataUpdatedAt]);

  const { data: hourlyData = [], isLoading: hourlyLoading } = useGetHourlyRevenue({
    query: {
      queryKey: getGetHourlyRevenueQueryKey(),
      refetchInterval: LIVE_REFRESH_MS,
    },
  });

  const isLoading = statsLoading || realtimeLoading;

  return (
    <ProtectedRoute adminOnly>
      <AdminLayout>
        <div className="flex flex-col gap-6 pb-8">

          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-black text-white">Dashboard</h1>
              <p className="text-sm text-muted-foreground mt-0.5">Platform overview · auto-refreshes every 30s</p>
            </div>
            <div className="flex items-center gap-3">
              <LiveBadge lastUpdated={lastUpdated} />
              <Badge className="bg-primary/10 text-primary border-primary/20 text-xs hidden md:flex">
                {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              </Badge>
            </div>
          </div>

          {/* ── Real-time metrics strip ─────────────────────────────────── */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-4 h-4 text-primary" />
              <p className="text-sm font-semibold text-white">Real-Time Activity</p>
              {realtimeLoading && <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />}
            </div>

            {realtime ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                <RealtimeCard
                  icon={Users}
                  label="Active Now"
                  value={realtime.activeNow.toLocaleString()}
                  sub="bet in last 10m"
                  iconColor="text-primary"
                  iconBg="bg-primary/10"
                />
                <RealtimeCard
                  icon={Activity}
                  label="Bets / Min"
                  value={realtime.betsPerMinute.toFixed(1)}
                  sub="last 60 seconds"
                  iconColor="text-blue-400"
                  iconBg="bg-blue-500/10"
                />
                <RealtimeCard
                  icon={Gamepad2}
                  label="Bets Today"
                  value={realtime.betsToday.toLocaleString()}
                  iconColor="text-indigo-400"
                  iconBg="bg-indigo-500/10"
                />
                <RealtimeCard
                  icon={TrendingUp}
                  label="GGR Last 1h"
                  value={`$${realtime.revenueLast1h.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                  iconColor="text-emerald-400"
                  iconBg="bg-emerald-500/10"
                  trend="up"
                />
                <RealtimeCard
                  icon={ArrowDownLeft}
                  label="Deposits 24h"
                  value={`$${realtime.depositsLast24h.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`}
                  iconColor="text-sky-400"
                  iconBg="bg-sky-500/10"
                />
                <RealtimeCard
                  icon={ArrowUpRight}
                  label="Withdrawals 24h"
                  value={`$${realtime.withdrawalsLast24h.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`}
                  iconColor="text-orange-400"
                  iconBg="bg-orange-500/10"
                />
                <RealtimeCard
                  icon={UserPlus}
                  label="New Players 24h"
                  value={realtime.newPlayersLast24h.toLocaleString()}
                  iconColor="text-purple-400"
                  iconBg="bg-purple-500/10"
                />
                <RealtimeCard
                  icon={Crown}
                  label="Top Game Today"
                  value={realtime.topGameToday.length > 9 ? realtime.topGameToday.slice(0, 9) + "…" : realtime.topGameToday}
                  sub={realtime.topGameToday}
                  iconColor="text-amber-400"
                  iconBg="bg-amber-500/10"
                />
              </div>
            ) : isLoading ? (
              <div className="h-24 flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : null}
          </div>

          {/* ── KPI summary cards ──────────────────────────────────────── */}
          {stats && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="bg-card border-border/60">
                <CardHeader className="flex flex-row items-center justify-between pb-2 pt-4 px-4">
                  <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Revenue</CardTitle>
                  <DollarSign className="w-4 h-4 text-primary" />
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <div className="text-2xl font-black text-white tabular-nums">
                    ${stats.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <p className="text-xs text-primary mt-1 font-medium">
                    +${stats.ggrToday.toLocaleString(undefined, { minimumFractionDigits: 2 })} GGR today
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-card border-border/60">
                <CardHeader className="flex flex-row items-center justify-between pb-2 pt-4 px-4">
                  <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Players</CardTitle>
                  <Users className="w-4 h-4 text-indigo-400" />
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <div className="text-2xl font-black text-white tabular-nums">{stats.totalPlayers.toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stats.activePlayers.toLocaleString()} active accounts
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-card border-border/60">
                <CardHeader className="flex flex-row items-center justify-between pb-2 pt-4 px-4">
                  <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Pending Withdrawals</CardTitle>
                  <AlertCircle className="w-4 h-4 text-orange-400" />
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <div className={cn("text-2xl font-black tabular-nums", stats.pendingWithdrawals > 0 ? "text-orange-400" : "text-white")}>
                    {stats.pendingWithdrawals}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    {stats.pendingWithdrawals > 0 ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-5 px-1.5 text-[11px] text-orange-400 hover:text-orange-300 hover:bg-orange-500/10 p-0"
                        onClick={() => navigate("/admin/transactions")}
                      >
                        Review now →
                      </Button>
                    ) : (
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" /> All clear
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-card border-border/60">
                <CardHeader className="flex flex-row items-center justify-between pb-2 pt-4 px-4">
                  <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Active Bonuses</CardTitle>
                  <Gift className="w-4 h-4 text-purple-400" />
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <div className="text-2xl font-black text-white tabular-nums">{stats.activeBonuses.toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground mt-1">{stats.newPlayersToday} new players today</p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ── Charts row ──────────────────────────────────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">

            {/* Hourly breakdown (today) */}
            <Card className="bg-card border-border/60 lg:col-span-2">
              <CardHeader className="px-5 pt-5 pb-2">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
                      <Clock className="w-4 h-4 text-primary" />
                      Today by Hour
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">GGR + deposits hour by hour</p>
                  </div>
                  {hourlyLoading && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
                </div>
              </CardHeader>
              <CardContent className="px-2 pb-4">
                <div className="h-[280px]">
                  {hourlyData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={hourlyData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis
                          dataKey="hour"
                          stroke="hsl(var(--muted-foreground))"
                          fontSize={10}
                          tickLine={false}
                          axisLine={false}
                          interval={2}
                        />
                        <YAxis
                          stroke="hsl(var(--muted-foreground))"
                          fontSize={10}
                          tickLine={false}
                          axisLine={false}
                          tickFormatter={(v) => `$${v}`}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Bar dataKey="ggr" name="GGR" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} fillOpacity={0.9} />
                        <Bar dataKey="deposits" name="Deposits" fill="hsl(217 80% 75%)" radius={[3, 3, 0, 0]} fillOpacity={0.6} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  ) : hourlyLoading ? (
                    <div className="h-full flex items-center justify-center">
                      <Loader2 className="w-6 h-6 animate-spin text-primary" />
                    </div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-muted-foreground gap-2">
                      <Activity className="w-8 h-8 opacity-30" />
                      <p className="text-sm">No activity yet today</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Daily GGR multi-series chart */}
            <Card className="bg-card border-border/60 lg:col-span-3">
              <CardHeader className="px-5 pt-5 pb-2">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-primary" />
                      Revenue Trend
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">GGR, deposits & withdrawals</p>
                  </div>
                  <Select value={period} onValueChange={(v) => setPeriod(v as GetRevenueChartPeriod)}>
                    <SelectTrigger className="w-[120px] bg-background border-border h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="7d">Last 7 Days</SelectItem>
                      <SelectItem value="30d">Last 30 Days</SelectItem>
                      <SelectItem value="90d">Last 90 Days</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent className="px-2 pb-4">
                <div className="h-[280px]">
                  {chartLoading ? (
                    <div className="h-full flex items-center justify-center">
                      <Loader2 className="w-6 h-6 animate-spin text-primary" />
                    </div>
                  ) : chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="gradGgr" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="gradDeposits" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(160 60% 50%)" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="hsl(160 60% 50%)" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="gradWithdrawals" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(0 70% 60%)" stopOpacity={0.15} />
                            <stop offset="95%" stopColor="hsl(0 70% 60%)" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis
                          dataKey="date"
                          stroke="hsl(var(--muted-foreground))"
                          fontSize={10}
                          tickLine={false}
                          axisLine={false}
                          tickFormatter={(v) => new Date(v).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                          interval={period === "7d" ? 0 : period === "30d" ? 4 : 13}
                        />
                        <YAxis
                          stroke="hsl(var(--muted-foreground))"
                          fontSize={10}
                          tickLine={false}
                          axisLine={false}
                          tickFormatter={(v) => `$${v}`}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend
                          wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
                          formatter={(v) => <span className="text-muted-foreground capitalize">{v}</span>}
                        />
                        <Area type="monotone" dataKey="deposits" name="Deposits" stroke="hsl(160 60% 50%)" strokeWidth={1.5} fillOpacity={1} fill="url(#gradDeposits)" />
                        <Area type="monotone" dataKey="withdrawals" name="Withdrawals" stroke="hsl(0 70% 60%)" strokeWidth={1.5} fillOpacity={1} fill="url(#gradWithdrawals)" />
                        <Area type="monotone" dataKey="ggr" name="GGR" stroke="hsl(var(--primary))" strokeWidth={2} fillOpacity={1} fill="url(#gradGgr)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-muted-foreground gap-2">
                      <TrendingUp className="w-8 h-8 opacity-30" />
                      <p className="text-sm">No data for this period</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* ── Quick Actions ────────────────────────────────────────────── */}
          <div>
            <p className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary" /> Quick Actions
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: "Review Withdrawals", icon: ArrowUpRight, path: "/admin/transactions", urgent: (stats?.pendingWithdrawals ?? 0) > 0, count: stats?.pendingWithdrawals },
                { label: "Manage Players", icon: Users, path: "/admin/users" },
                { label: "Game Statistics", icon: Gamepad2, path: "/admin/games" },
                { label: "Manage Bonuses", icon: Gift, path: "/admin/bonuses" },
              ].map((action) => (
                <button
                  key={action.label}
                  onClick={() => navigate(action.path)}
                  className={cn(
                    "relative flex items-center gap-3 rounded-xl border p-4 text-left transition-all hover:border-primary/40 hover:bg-primary/5 group",
                    action.urgent ? "border-orange-500/30 bg-orange-500/5" : "border-border/60 bg-card"
                  )}
                >
                  <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0", action.urgent ? "bg-orange-500/15" : "bg-primary/10")}>
                    <action.icon className={cn("w-4 h-4", action.urgent ? "text-orange-400" : "text-primary")} />
                  </div>
                  <div>
                    <p className={cn("text-sm font-semibold", action.urgent ? "text-orange-400" : "text-white")}>{action.label}</p>
                    {action.urgent && action.count != null && action.count > 0 && (
                      <p className="text-xs text-orange-400/70">{action.count} pending</p>
                    )}
                  </div>
                  {action.urgent && action.count != null && action.count > 0 && (
                    <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-orange-500 text-black text-[10px] font-black flex items-center justify-center">
                      {action.count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

        </div>
      </AdminLayout>
    </ProtectedRoute>
  );
}
