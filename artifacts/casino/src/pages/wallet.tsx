import { useState } from "react";
import { MainLayout } from "@/components/layout/main-layout";
import { 
  useGetWalletBalance, 
  getGetWalletBalanceQueryKey,
  useDeposit,
  useWithdraw,
  useListWalletTransactions,
  getListWalletTransactionsQueryKey,
  useRedeemPromoCode,
  DepositInputMethod,
  WithdrawInputMethod
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { ArrowDownLeft, ArrowUpRight, Loader2, Wallet as WalletIcon, Coins, History, Tag } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const depositSchema = z.object({
  amount: z.coerce.number().min(10, "Minimum deposit is $10"),
  method: z.enum(["card", "crypto", "bank"] as const),
});

const withdrawSchema = z.object({
  amount: z.coerce.number().min(20, "Minimum withdrawal is $20"),
  method: z.enum(["card", "crypto", "bank"] as const),
});

export default function Wallet() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: balance, isLoading: balanceLoading } = useGetWalletBalance({
    query: { queryKey: getGetWalletBalanceQueryKey() }
  });

  const { data: transactionsData, isLoading: txLoading } = useListWalletTransactions({ limit: 50 }, {
    query: { queryKey: getListWalletTransactionsQueryKey({ limit: 50 }) }
  });

  const depositMutation = useDeposit();
  const withdrawMutation = useWithdraw();
  const redeemMutation = useRedeemPromoCode();
  const [promoCode, setPromoCode] = useState("");

  const depositForm = useForm<z.infer<typeof depositSchema>>({
    resolver: zodResolver(depositSchema),
    defaultValues: { amount: 50, method: "crypto" },
  });

  const withdrawForm = useForm<z.infer<typeof withdrawSchema>>({
    resolver: zodResolver(withdrawSchema),
    defaultValues: { amount: 50, method: "crypto" },
  });

  const onDeposit = async (data: z.infer<typeof depositSchema>) => {
    try {
      await depositMutation.mutateAsync({ data });
      toast({ title: "Deposit initiated", description: `Successfully deposited $${data.amount}` });
      depositForm.reset();
      queryClient.invalidateQueries({ queryKey: getGetWalletBalanceQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListWalletTransactionsQueryKey({ limit: 50 }) });
    } catch (e: any) {
      toast({ title: "Deposit failed", description: e.message, variant: "destructive" });
    }
  };

  const onWithdraw = async (data: z.infer<typeof withdrawSchema>) => {
    try {
      await withdrawMutation.mutateAsync({ data });
      toast({ title: "Withdrawal requested", description: `Successfully requested $${data.amount}` });
      withdrawForm.reset();
      queryClient.invalidateQueries({ queryKey: getGetWalletBalanceQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListWalletTransactionsQueryKey({ limit: 50 }) });
    } catch (e: any) {
      toast({ title: "Withdrawal failed", description: e.message, variant: "destructive" });
    }
  };

  const onRedeemPromo = async () => {
    if (!promoCode.trim()) return;
    try {
      const result = await redeemMutation.mutateAsync({ data: { code: promoCode.trim() } });
      toast({ title: "Promo code redeemed!", description: result.message });
      setPromoCode("");
      queryClient.invalidateQueries({ queryKey: getGetWalletBalanceQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListWalletTransactionsQueryKey({ limit: 50 }) });
    } catch (e: any) {
      toast({ title: "Invalid code", description: e.message ?? "Could not redeem promo code", variant: "destructive" });
    }
  };

  return (
    <MainLayout>
      <div className="flex flex-col gap-6 p-4 md:p-8">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <WalletIcon className="w-8 h-8 text-primary" />
          Wallet
        </h1>

        {/* Balance Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-card border-border shadow-lg bg-gradient-to-br from-card to-card/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Balance</CardTitle>
            </CardHeader>
            <CardContent>
              {balanceLoading ? <Loader2 className="w-6 h-6 animate-spin text-primary" /> : (
                <div className="text-3xl font-bold text-white">${balance?.mainBalance.toFixed(2) || '0.00'}</div>
              )}
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Bonus Balance</CardTitle>
            </CardHeader>
            <CardContent>
              {balanceLoading ? <Loader2 className="w-6 h-6 animate-spin text-primary" /> : (
                <div className="text-xl font-bold text-accent">${balance?.bonusBalance.toFixed(2) || '0.00'}</div>
              )}
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Locked Balance</CardTitle>
            </CardHeader>
            <CardContent>
              {balanceLoading ? <Loader2 className="w-6 h-6 animate-spin text-primary" /> : (
                <div className="text-xl font-bold text-muted-foreground">${balance?.lockedBalance.toFixed(2) || '0.00'}</div>
              )}
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Cashback</CardTitle>
            </CardHeader>
            <CardContent>
              {balanceLoading ? <Loader2 className="w-6 h-6 animate-spin text-primary" /> : (
                <div className="text-xl font-bold text-secondary">${balance?.cashbackBalance.toFixed(2) || '0.00'}</div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-6">
            {/* Promo Code */}
            <Card className="bg-card border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Tag className="w-4 h-4 text-accent" />
                  Promo Code
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Input
                    value={promoCode}
                    onChange={e => setPromoCode(e.target.value.toUpperCase())}
                    placeholder="Enter code (e.g. WELCOME100)"
                    className="bg-background border-border font-mono text-sm uppercase"
                    onKeyDown={e => e.key === "Enter" && onRedeemPromo()}
                  />
                  <Button
                    onClick={onRedeemPromo}
                    disabled={redeemMutation.isPending || !promoCode.trim()}
                    className="bg-accent hover:bg-accent/90 text-accent-foreground px-4 shrink-0"
                  >
                    {redeemMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Redeem"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Actions Tabs */}
            <Card className="bg-card border-border">
              <Tabs defaultValue="deposit" className="w-full">
                <CardHeader className="pb-0 border-b border-border">
                  <TabsList className="w-full grid grid-cols-2 bg-transparent gap-4 h-auto p-0 mb-4">
                    <TabsTrigger value="deposit" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground py-3">
                      <ArrowDownLeft className="w-4 h-4 mr-2" /> Deposit
                    </TabsTrigger>
                    <TabsTrigger value="withdraw" className="data-[state=active]:bg-card-foreground data-[state=active]:text-card bg-muted py-3">
                      <ArrowUpRight className="w-4 h-4 mr-2" /> Withdraw
                    </TabsTrigger>
                  </TabsList>
                </CardHeader>
                <CardContent className="pt-6">
                  <TabsContent value="deposit" className="mt-0">
                    <form onSubmit={depositForm.handleSubmit(onDeposit)} className="space-y-4">
                      <div className="space-y-2">
                        <Label>Method</Label>
                        <Select 
                          onValueChange={(val: any) => depositForm.setValue("method", val)} 
                          defaultValue={depositForm.getValues("method")}
                        >
                          <SelectTrigger className="bg-background border-border">
                            <SelectValue placeholder="Select method" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="crypto">Crypto (BTC, ETH, USDT)</SelectItem>
                            <SelectItem value="card">Credit Card</SelectItem>
                            <SelectItem value="bank">Bank Transfer</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Amount (USD)</Label>
                        <Input 
                          type="number" 
                          step="0.01"
                          className="bg-background border-border text-lg h-12"
                          {...depositForm.register("amount")}
                        />
                        {depositForm.formState.errors.amount && (
                          <p className="text-sm text-destructive">{depositForm.formState.errors.amount.message}</p>
                        )}
                      </div>
                      <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground h-12" disabled={depositMutation.isPending}>
                        {depositMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Coins className="w-5 h-5 mr-2" />}
                        Deposit Funds
                      </Button>
                    </form>
                  </TabsContent>
                  
                  <TabsContent value="withdraw" className="mt-0">
                    <form onSubmit={withdrawForm.handleSubmit(onWithdraw)} className="space-y-4">
                      <div className="space-y-2">
                        <Label>Method</Label>
                        <Select 
                          onValueChange={(val: any) => withdrawForm.setValue("method", val)} 
                          defaultValue={withdrawForm.getValues("method")}
                        >
                          <SelectTrigger className="bg-background border-border">
                            <SelectValue placeholder="Select method" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="crypto">Crypto (BTC, ETH, USDT)</SelectItem>
                            <SelectItem value="card">Credit Card</SelectItem>
                            <SelectItem value="bank">Bank Transfer</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Amount (USD)</Label>
                        <Input 
                          type="number" 
                          step="0.01"
                          className="bg-background border-border text-lg h-12"
                          {...withdrawForm.register("amount")}
                        />
                        {withdrawForm.formState.errors.amount && (
                          <p className="text-sm text-destructive">{withdrawForm.formState.errors.amount.message}</p>
                        )}
                      </div>
                      <Button type="submit" className="w-full bg-white text-black hover:bg-white/90 h-12" disabled={withdrawMutation.isPending}>
                        {withdrawMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <ArrowUpRight className="w-5 h-5 mr-2" />}
                        Request Withdrawal
                      </Button>
                    </form>
                  </TabsContent>
                </CardContent>
              </Tabs>
            </Card>
          </div>

          <div className="lg:col-span-2">
            <Card className="bg-card border-border h-full flex flex-col">
              <CardHeader className="flex flex-row items-center justify-between pb-2 border-b border-border">
                <CardTitle className="text-lg flex items-center gap-2">
                  <History className="w-5 h-5 text-primary" />
                  Transaction History
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 flex-1 overflow-auto">
                {txLoading ? (
                  <div className="flex items-center justify-center p-8">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  </div>
                ) : (
                  <Table>
                    <TableHeader className="bg-sidebar">
                      <TableRow className="border-border hover:bg-transparent">
                        <TableHead>Type</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {transactionsData?.transactions.map((tx) => (
                        <TableRow key={tx.id} className="border-border hover:bg-muted/50">
                          <TableCell className="capitalize font-medium text-white flex items-center gap-2">
                            {tx.type === 'deposit' || tx.type === 'win' || tx.type === 'bonus' || tx.type === 'cashback' ? (
                              <ArrowDownLeft className="w-4 h-4 text-primary" />
                            ) : (
                              <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
                            )}
                            {tx.type}
                          </TableCell>
                          <TableCell className={['deposit', 'win', 'bonus', 'cashback'].includes(tx.type) ? "text-primary font-bold" : "text-white"}>
                            {['deposit', 'win', 'bonus', 'cashback'].includes(tx.type) ? '+' : '-'}${tx.amount.toFixed(2)}
                          </TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              tx.status === 'completed' ? 'bg-primary/20 text-primary' :
                              tx.status === 'pending' ? 'bg-accent/20 text-accent' :
                              'bg-destructive/20 text-destructive'
                            }`}>
                              {tx.status}
                            </span>
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            {new Date(tx.createdAt).toLocaleDateString()}
                          </TableCell>
                        </TableRow>
                      ))}
                      {!transactionsData?.transactions.length && (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center p-8 text-muted-foreground">
                            No transactions found.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
