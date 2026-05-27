import { AdminLayout } from "@/components/layout/admin-layout";
import { ProtectedRoute } from "@/components/auth/protected-route";
import {
  useListAdminEvents,
  getListAdminEventsQueryKey,
  useSettleEvent,
  useUpdateAdminEvent,
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, CheckCircle2, Edit2, RefreshCw, Wifi } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { AdminEventItem } from "@workspace/api-client-react";

export default function AdminSportsbook() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [settleDialog, setSettleDialog] = useState<AdminEventItem | null>(null);
  const [scoreDialog, setScoreDialog] = useState<AdminEventItem | null>(null);
  const [settleForm, setSettleForm] = useState({ homeScore: "", awayScore: "", winningSide: "home" });
  const [scoreForm, setScoreForm] = useState({ homeScore: "", awayScore: "", minute: "", status: "" });
  const [syncing, setSyncing] = useState(false);

  const handleSyncOdds = async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/admin/sync-odds", { method: "POST", headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sync failed");
      toast({
        title: "Odds synced successfully",
        description: `${data.eventsUpserted} events updated across ${data.sportsProcessed} sports.${data.errors?.length ? ` (${data.errors.length} errors)` : ""}`,
      });
      queryClient.invalidateQueries();
    } catch (err: any) {
      toast({ title: "Sync failed", description: err.message, variant: "destructive" });
    } finally {
      setSyncing(false);
    }
  };

  const { data, isLoading } = useListAdminEvents(
    { status: statusFilter !== "all" ? statusFilter : undefined, limit: 50 },
    { query: { queryKey: getListAdminEventsQueryKey({ status: statusFilter !== "all" ? statusFilter : undefined, limit: 50 }) } }
  );

  const settleEvent = useSettleEvent({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAdminEventsQueryKey() });
        toast({ title: "Event settled", description: "All bets have been auto-settled" });
        setSettleDialog(null);
      },
      onError: (e: any) => {
        toast({ title: "Error", description: e.message, variant: "destructive" });
      }
    }
  });

  const updateEvent = useUpdateAdminEvent({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAdminEventsQueryKey() });
        toast({ title: "Event updated" });
        setScoreDialog(null);
      }
    }
  });

  const openSettle = (event: AdminEventItem) => {
    setSettleForm({ homeScore: String(event.homeScore ?? 0), awayScore: String(event.awayScore ?? 0), winningSide: "home" });
    setSettleDialog(event);
  };

  const openScore = (event: AdminEventItem) => {
    setScoreForm({ homeScore: String(event.homeScore ?? 0), awayScore: String(event.awayScore ?? 0), minute: String(event.minute ?? ""), status: event.status });
    setScoreDialog(event);
  };

  const statusBadge = (status: string) => {
    const classes: Record<string, string> = {
      live: "bg-red-500/20 text-red-400",
      upcoming: "bg-blue-500/20 text-blue-400",
      finished: "bg-muted text-muted-foreground",
      cancelled: "bg-destructive/20 text-destructive",
    };
    return classes[status] ?? "bg-muted text-muted-foreground";
  };

  return (
    <ProtectedRoute adminOnly>
      <AdminLayout>
        <div className="flex flex-col gap-6">
          <div className="flex justify-between items-center flex-wrap gap-3">
            <div>
              <h1 className="text-2xl font-bold text-white">Sportsbook Management</h1>
              <p className="text-sm text-muted-foreground mt-0.5">Live odds via The Odds API</p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                onClick={handleSyncOdds}
                disabled={syncing}
                className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold h-9"
              >
                {syncing ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Syncing…</>
                ) : (
                  <><Wifi className="w-4 h-4" /> Sync Live Odds</>
                )}
              </Button>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[160px] bg-background border-border h-9">
                  <SelectValue placeholder="Filter status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Events</SelectItem>
                  <SelectItem value="upcoming">Upcoming</SelectItem>
                  <SelectItem value="live">Live</SelectItem>
                  <SelectItem value="finished">Finished</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Card className="bg-card border-border">
            <CardContent className="p-0">
              {isLoading ? (
                <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
              ) : (
                <Table>
                  <TableHeader className="bg-sidebar">
                    <TableRow className="border-border">
                      <TableHead>Event</TableHead>
                      <TableHead>League / Sport</TableHead>
                      <TableHead>Score</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Start Time</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data?.events.map((event) => (
                      <TableRow key={event.id} className="border-border hover:bg-muted/50">
                        <TableCell>
                          <div className="font-medium text-white">{event.homeTeam}</div>
                          <div className="text-xs text-muted-foreground">vs {event.awayTeam}</div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm text-white">{event.leagueName}</div>
                          <div className="text-xs text-muted-foreground">{event.sportIcon} {event.sport}</div>
                        </TableCell>
                        <TableCell>
                          {event.homeScore !== null && event.awayScore !== null ? (
                            <span className="font-mono font-bold text-white">{event.homeScore} - {event.awayScore}</span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                          {event.minute && <span className="ml-2 text-xs text-red-400">{event.minute}'</span>}
                        </TableCell>
                        <TableCell>
                          <span className={`px-2 py-1 rounded text-xs font-bold uppercase tracking-wider ${statusBadge(event.status)}`}>
                            {event.status}
                          </span>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(event.startTime).toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-2 justify-end">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openScore(event)}
                              className="gap-1 border-border"
                            >
                              <Edit2 className="w-3 h-3" />
                              Score
                            </Button>
                            {event.status !== "finished" && (
                              <Button
                                size="sm"
                                onClick={() => openSettle(event)}
                                className="gap-1 bg-primary hover:bg-primary/90"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                Settle
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {data?.events.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center p-8 text-muted-foreground">No events found.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Settle Dialog */}
        <Dialog open={!!settleDialog} onOpenChange={() => setSettleDialog(null)}>
          <DialogContent className="bg-card border-border text-white">
            <DialogHeader>
              <DialogTitle>Settle Event</DialogTitle>
              {settleDialog && (
                <p className="text-sm text-muted-foreground">{settleDialog.homeTeam} vs {settleDialog.awayTeam}</p>
              )}
            </DialogHeader>
            <div className="flex flex-col gap-4 pt-2">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground mb-1 block">Home Score</Label>
                  <Input type="number" value={settleForm.homeScore} onChange={e => setSettleForm(f => ({ ...f, homeScore: e.target.value }))} className="bg-background border-border" min="0" />
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground mb-1 block">Away Score</Label>
                  <Input type="number" value={settleForm.awayScore} onChange={e => setSettleForm(f => ({ ...f, awayScore: e.target.value }))} className="bg-background border-border" min="0" />
                </div>
              </div>
              <div>
                <Label className="text-sm text-muted-foreground mb-1 block">Match Winner</Label>
                <Select value={settleForm.winningSide} onValueChange={v => setSettleForm(f => ({ ...f, winningSide: v }))}>
                  <SelectTrigger className="bg-background border-border"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="home">Home Win ({settleDialog?.homeTeam})</SelectItem>
                    <SelectItem value="draw">Draw</SelectItem>
                    <SelectItem value="away">Away Win ({settleDialog?.awayTeam})</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-3 mt-2">
                <Button variant="outline" onClick={() => setSettleDialog(null)} className="flex-1 border-border">Cancel</Button>
                <Button
                  onClick={() => settleDialog && settleEvent.mutate({ id: settleDialog.id, data: { homeScore: parseInt(settleForm.homeScore), awayScore: parseInt(settleForm.awayScore), winningSide: settleForm.winningSide as "home"|"draw"|"away" } })}
                  disabled={settleEvent.isPending}
                  className="flex-1 bg-primary hover:bg-primary/90"
                >
                  {settleEvent.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirm Settle"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Score Update Dialog */}
        <Dialog open={!!scoreDialog} onOpenChange={() => setScoreDialog(null)}>
          <DialogContent className="bg-card border-border text-white">
            <DialogHeader>
              <DialogTitle>Update Score</DialogTitle>
              {scoreDialog && (
                <p className="text-sm text-muted-foreground">{scoreDialog.homeTeam} vs {scoreDialog.awayTeam}</p>
              )}
            </DialogHeader>
            <div className="flex flex-col gap-4 pt-2">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground mb-1 block">Home Score</Label>
                  <Input type="number" value={scoreForm.homeScore} onChange={e => setScoreForm(f => ({ ...f, homeScore: e.target.value }))} className="bg-background border-border" min="0" />
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground mb-1 block">Away Score</Label>
                  <Input type="number" value={scoreForm.awayScore} onChange={e => setScoreForm(f => ({ ...f, awayScore: e.target.value }))} className="bg-background border-border" min="0" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground mb-1 block">Minute</Label>
                  <Input type="number" value={scoreForm.minute} onChange={e => setScoreForm(f => ({ ...f, minute: e.target.value }))} className="bg-background border-border" min="0" max="120" placeholder="45" />
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground mb-1 block">Status</Label>
                  <Select value={scoreForm.status} onValueChange={v => setScoreForm(f => ({ ...f, status: v }))}>
                    <SelectTrigger className="bg-background border-border"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="upcoming">Upcoming</SelectItem>
                      <SelectItem value="live">Live</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex gap-3 mt-2">
                <Button variant="outline" onClick={() => setScoreDialog(null)} className="flex-1 border-border">Cancel</Button>
                <Button
                  onClick={() => scoreDialog && updateEvent.mutate({ id: scoreDialog.id, data: { homeScore: scoreForm.homeScore ? parseInt(scoreForm.homeScore) : undefined, awayScore: scoreForm.awayScore ? parseInt(scoreForm.awayScore) : undefined, minute: scoreForm.minute ? parseInt(scoreForm.minute) : undefined, status: scoreForm.status || undefined } })}
                  disabled={updateEvent.isPending}
                  className="flex-1 bg-primary hover:bg-primary/90"
                >
                  {updateEvent.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Update"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </AdminLayout>
    </ProtectedRoute>
  );
}
