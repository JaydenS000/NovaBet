import { AdminLayout } from "@/components/layout/admin-layout";
import { ProtectedRoute } from "@/components/auth/protected-route";
import {
  useListAdminBonuses,
  getListAdminBonusesQueryKey,
  useCreateBonus,
  useUpdateBonus,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, Plus, Power, PowerOff } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function AdminBonuses() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", type: "deposit", value: "", minDeposit: "0", wageringRequirement: "30" });

  const { data: bonuses = [], isLoading } = useListAdminBonuses({
    query: { queryKey: getListAdminBonusesQueryKey() }
  });

  const createBonus = useCreateBonus({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAdminBonusesQueryKey() });
        toast({ title: "Bonus created" });
        setOpen(false);
        setForm({ name: "", description: "", type: "deposit", value: "", minDeposit: "0", wageringRequirement: "30" });
      },
    }
  });

  const updateBonus = useUpdateBonus({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAdminBonusesQueryKey() });
        toast({ title: "Bonus updated" });
      },
    }
  });

  const toggleActive = (id: number, isActive: boolean) => {
    updateBonus.mutate({ id, data: { isActive: !isActive } });
  };

  const handleCreate = () => {
    if (!form.name || !form.value) return;
    createBonus.mutate({ data: {
      name: form.name,
      description: form.description || undefined,
      type: form.type,
      value: parseFloat(form.value),
      minDeposit: parseFloat(form.minDeposit),
      wageringRequirement: parseFloat(form.wageringRequirement),
    }});
  };

  return (
    <ProtectedRoute adminOnly>
      <AdminLayout>
        <div className="flex flex-col gap-6">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-white">Bonus Management</h1>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2 bg-primary hover:bg-primary/90">
                  <Plus className="w-4 h-4" />
                  New Bonus
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-card border-border text-white">
                <DialogHeader>
                  <DialogTitle>Create Bonus</DialogTitle>
                </DialogHeader>
                <div className="flex flex-col gap-4 pt-2">
                  <div>
                    <Label className="text-sm text-muted-foreground mb-1 block">Name</Label>
                    <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="bg-background border-border" placeholder="Welcome Bonus" />
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground mb-1 block">Description</Label>
                    <Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="bg-background border-border" placeholder="Optional description" />
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground mb-1 block">Type</Label>
                    <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v }))}>
                      <SelectTrigger className="bg-background border-border"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="welcome">Welcome</SelectItem>
                        <SelectItem value="deposit">Deposit</SelectItem>
                        <SelectItem value="reload">Reload</SelectItem>
                        <SelectItem value="cashback">Cashback</SelectItem>
                        <SelectItem value="free_spins">Free Spins</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label className="text-sm text-muted-foreground mb-1 block">Value ($)</Label>
                      <Input value={form.value} onChange={e => setForm(f => ({ ...f, value: e.target.value }))} className="bg-background border-border" type="number" placeholder="100" />
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground mb-1 block">Min Deposit</Label>
                      <Input value={form.minDeposit} onChange={e => setForm(f => ({ ...f, minDeposit: e.target.value }))} className="bg-background border-border" type="number" placeholder="0" />
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground mb-1 block">Wagering</Label>
                      <Input value={form.wageringRequirement} onChange={e => setForm(f => ({ ...f, wageringRequirement: e.target.value }))} className="bg-background border-border" type="number" placeholder="30" />
                    </div>
                  </div>
                  <Button onClick={handleCreate} disabled={createBonus.isPending} className="bg-primary hover:bg-primary/90 mt-2">
                    {createBonus.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Create Bonus"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <Card className="bg-card border-border">
            <CardContent className="p-0">
              {isLoading ? (
                <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
              ) : (
                <Table>
                  <TableHeader className="bg-sidebar">
                    <TableRow className="border-border">
                      <TableHead>Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Value</TableHead>
                      <TableHead className="text-right">Min Deposit</TableHead>
                      <TableHead className="text-right">Wagering</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bonuses.map((b) => (
                      <TableRow key={b.id} className="border-border hover:bg-muted/50">
                        <TableCell>
                          <div className="font-medium text-white">{b.name}</div>
                          {b.description && <div className="text-xs text-muted-foreground mt-0.5">{b.description}</div>}
                        </TableCell>
                        <TableCell>
                          <span className="px-2 py-1 rounded text-xs font-bold uppercase tracking-wider bg-accent/20 text-accent">
                            {b.type}
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-mono font-bold text-primary">${b.value.toLocaleString()}</TableCell>
                        <TableCell className="text-right text-muted-foreground">${b.minDeposit}</TableCell>
                        <TableCell className="text-right text-muted-foreground">{b.wageringRequirement}x</TableCell>
                        <TableCell>
                          <span className={`px-2 py-1 rounded text-xs font-bold uppercase tracking-wider ${
                            b.isActive ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
                          }`}>
                            {b.isActive ? "Active" : "Disabled"}
                          </span>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {b.createdAt ? new Date(b.createdAt).toLocaleDateString() : "-"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => toggleActive(b.id, b.isActive)}
                            className="gap-1 border-border"
                          >
                            {b.isActive ? <PowerOff className="w-3 h-3" /> : <Power className="w-3 h-3" />}
                            {b.isActive ? "Disable" : "Enable"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {bonuses.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center p-8 text-muted-foreground">No bonuses found.</TableCell>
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
