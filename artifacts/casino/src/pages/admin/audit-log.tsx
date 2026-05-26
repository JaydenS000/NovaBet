import { AdminLayout } from "@/components/layout/admin-layout";
import { ProtectedRoute } from "@/components/auth/protected-route";
import {
  useGetAuditLog,
  getGetAuditLogQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, ShieldCheck } from "lucide-react";

const actionColor: Record<string, string> = {
  update_user_status: "bg-accent/20 text-accent",
  update_user_role: "bg-purple-500/20 text-purple-400",
  adjust_balance: "bg-yellow-500/20 text-yellow-400",
  approve_withdrawal: "bg-primary/20 text-primary",
  create_bonus: "bg-green-500/20 text-green-400",
  update_bonus: "bg-blue-500/20 text-blue-400",
  settle_event: "bg-orange-500/20 text-orange-400",
  update_event: "bg-blue-500/20 text-blue-400",
};

export default function AdminAuditLog() {
  const { data, isLoading } = useGetAuditLog(
    { limit: 100 },
    { query: { queryKey: getGetAuditLogQueryKey({ limit: 100 }) } }
  );

  return (
    <ProtectedRoute adminOnly>
      <AdminLayout>
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold text-white">Audit Log</h1>
            {data && (
              <span className="ml-2 px-3 py-1 rounded-full text-xs font-bold bg-muted text-muted-foreground">
                {data.total.toLocaleString()} entries
              </span>
            )}
          </div>

          <Card className="bg-card border-border">
            <CardContent className="p-0">
              {isLoading ? (
                <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
              ) : (
                <Table>
                  <TableHeader className="bg-sidebar">
                    <TableRow className="border-border">
                      <TableHead>Time</TableHead>
                      <TableHead>Admin</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Entity</TableHead>
                      <TableHead>Details</TableHead>
                      <TableHead>IP</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data?.logs.map((log) => (
                      <TableRow key={log.id} className="border-border hover:bg-muted/50">
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <span className="font-medium text-white">{log.actorUsername}</span>
                        </TableCell>
                        <TableCell>
                          <span className={`px-2 py-1 rounded text-xs font-bold uppercase tracking-wider ${actionColor[log.action] ?? "bg-muted text-muted-foreground"}`}>
                            {log.action.replace(/_/g, " ")}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-white">{log.entity}</span>
                          {log.entityId && <span className="ml-1 text-xs text-muted-foreground">#{log.entityId}</span>}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                          {log.details ? JSON.stringify(log.details) : "-"}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground font-mono">
                          {log.ipAddress ?? "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                    {data?.logs.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center p-8 text-muted-foreground">No audit logs yet.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </AdminLayout>
    </ProtectedRoute>
  );
}
