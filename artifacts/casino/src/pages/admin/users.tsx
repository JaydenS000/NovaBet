import { AdminLayout } from "@/components/layout/admin-layout";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { 
  useListAdminUsers, 
  getListAdminUsersQueryKey,
  useUpdateAdminUser
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Search, MoreHorizontal, ShieldAlert, CheckCircle, Ban } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function AdminUsers() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useListAdminUsers(
    { 
      search: debouncedSearch || undefined, 
      status: statusFilter !== "all" ? statusFilter : undefined,
      limit: 50 
    },
    { query: { queryKey: getListAdminUsersQueryKey({ search: debouncedSearch || undefined, status: statusFilter !== "all" ? statusFilter : undefined, limit: 50 }) } }
  );

  const updateMutation = useUpdateAdminUser();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setDebouncedSearch(search);
  };

  const handleStatusUpdate = async (id: number, status: 'active' | 'suspended' | 'banned') => {
    try {
      await updateMutation.mutateAsync({ data: { status }, id });
      toast({ title: "User updated", description: `User status changed to ${status}.` });
      queryClient.invalidateQueries({ queryKey: getListAdminUsersQueryKey() });
    } catch (e: any) {
      toast({ title: "Update failed", description: e.message, variant: "destructive" });
    }
  };

  return (
    <ProtectedRoute adminOnly>
      <AdminLayout>
        <div className="flex flex-col gap-6">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-white">User Management</h1>
          </div>

          <Card className="bg-card border-border">
            <CardContent className="p-4 md:p-6">
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <form onSubmit={handleSearch} className="flex-1 flex gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search username or email..."
                      className="pl-9 bg-background border-border"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                  <Button type="submit" variant="secondary">Search</Button>
                </form>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[180px] bg-background border-border">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                    <SelectItem value="banned">Banned</SelectItem>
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
                        <TableHead>User</TableHead>
                        <TableHead>Status & Role</TableHead>
                        <TableHead className="text-right">Balance</TableHead>
                        <TableHead className="text-right hidden md:table-cell">Total Wagered</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data?.users.map((u) => (
                        <TableRow key={u.id} className="border-border hover:bg-muted/50">
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-medium text-white">{u.username}</span>
                              <span className="text-xs text-muted-foreground">{u.email}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col items-start gap-1">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                u.status === 'active' ? 'bg-primary/20 text-primary' :
                                u.status === 'suspended' ? 'bg-amber-500/20 text-amber-500' :
                                'bg-destructive/20 text-destructive'
                              }`}>
                                {u.status}
                              </span>
                              <span className="text-xs text-muted-foreground capitalize">{u.role}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-mono font-medium text-white">
                            ${u.balance.toLocaleString(undefined, {minimumFractionDigits: 2})}
                          </TableCell>
                          <TableCell className="text-right hidden md:table-cell font-mono text-muted-foreground">
                            ${u.totalWagered.toLocaleString(undefined, {minimumFractionDigits: 2})}
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-white">
                                  <span className="sr-only">Open menu</span>
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                {u.status !== 'active' && (
                                  <DropdownMenuItem onClick={() => handleStatusUpdate(u.id, 'active')} className="text-primary cursor-pointer">
                                    <CheckCircle className="mr-2 h-4 w-4" /> Set Active
                                  </DropdownMenuItem>
                                )}
                                {u.status !== 'suspended' && (
                                  <DropdownMenuItem onClick={() => handleStatusUpdate(u.id, 'suspended')} className="text-amber-500 cursor-pointer">
                                    <ShieldAlert className="mr-2 h-4 w-4" /> Suspend
                                  </DropdownMenuItem>
                                )}
                                {u.status !== 'banned' && (
                                  <DropdownMenuItem onClick={() => handleStatusUpdate(u.id, 'banned')} className="text-destructive cursor-pointer">
                                    <Ban className="mr-2 h-4 w-4" /> Ban User
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                      {data?.users.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center p-8 text-muted-foreground">
                            No users found matching your search.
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
