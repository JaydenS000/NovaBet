import { AdminLayout } from "@/components/layout/admin-layout";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { 
  useListAdminTransactions, 
  getListAdminTransactionsQueryKey,
  useApproveWithdrawal,
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function AdminTransactions() {
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const params = { 
    type: typeFilter !== "all" ? typeFilter : undefined,
    status: statusFilter !== "all" ? statusFilter : undefined,
    limit: 100 
  };

  const { data, isLoading } = useListAdminTransactions(params, {
    query: { queryKey: getListAdminTransactionsQueryKey(params) }
  });

  const approve = useApproveWithdrawal({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAdminTransactionsQueryKey() });
        toast({ title: "Withdrawal approved" });
      },
      onError: (e: any) => {
        toast({ title: "Error", description: e.message, variant: "destructive" });
      }
    }
  });

  return (
    <ProtectedRoute adminOnly>
      <AdminLayout>
        <div className="flex flex-col gap-6">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-white">Transactions</h1>
            {data && (
              <span className="text-sm text-muted-foreground">
                {data.total.toLocaleString()} total
              </span>
            )}
          </div>

          <Card className="bg-card border-border">
            <CardContent className="p-4 md:p-6">
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-[180px] bg-background border-border">
                    <SelectValue placeholder="Filter by type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="deposit">Deposits</SelectItem>
                    <SelectItem value="withdrawal">Withdrawals</SelectItem>
                    <SelectItem value="wager">Wagers</SelectItem>
                    <SelectItem value="win">Wins</SelectItem>
                    <SelectItem value="bonus">Bonuses</SelectItem>
                    <SelectItem value="promo">Promo</SelectItem>
                    <SelectItem value="admin_credit">Admin Credit</SelectItem>
                    <SelectItem value="admin_debit">Admin Debit</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[180px] bg-background border-border">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="rounded-md border border-border overflow-hidden">
                {isLoading ? (
                  <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
                ) : (
                  <Table>
                    <TableHeader className="bg-sidebar">
                      <TableRow className="border-border">
                        <TableHead>ID</TableHead>
                        <TableHead>Player</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data?.transactions.map((t) => (
                        <TableRow key={t.id} className="border-border hover:bg-muted/50">
                          <TableCell className="font-mono text-xs text-muted-foreground">#{t.id}</TableCell>
                          <TableCell>
                            <span className="font-medium text-white">{t.username}</span>
                            <span className="block text-xs text-muted-foreground">ID: {t.playerId}</span>
                          </TableCell>
                          <TableCell>
                            <span className="capitalize text-sm">{t.type.replace(/_/g, " ")}</span>
                          </TableCell>
                          <TableCell className="text-right font-mono font-medium text-white">
                            ${t.amount.toLocaleString(undefined, {minimumFractionDigits: 2})} {t.currency}
                          </TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded text-xs font-bold uppercase tracking-wider ${
                              t.status === 'completed' ? 'bg-primary/20 text-primary' :
                              t.status === 'pending' ? 'bg-accent/20 text-accent' :
                              'bg-destructive/20 text-destructive'
                            }`}>
                              {t.status}
                            </span>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {new Date(t.createdAt).toLocaleString()}
                          </TableCell>
                          <TableCell className="text-right">
                            {t.type === "withdrawal" && t.status === "pending" && (
                              <Button
                                size="sm"
                                onClick={() => approve.mutate({ id: t.id })}
                                disabled={approve.isPending}
                                className="gap-1 bg-primary hover:bg-primary/90 text-xs"
                              >
                                {approve.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle className="w-3 h-3" />}
                                Approve
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                      {data?.transactions.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center p-8 text-muted-foreground">
                            No transactions found matching filters.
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
