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
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowDownLeft, ArrowUpRight, Loader2, Wallet as WalletIcon, 
  Coins, History, Tag, TrendingUp, Lock, Gift, AlertTriangle,
  CheckCircle, Clock, XCircle
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { cn } from "@/lib/utils";

const depositSchema = z.object({
  amount: z.coerce.number().min(10, "Minimum deposit is $10"),
  method: z.enum(["card", "crypto", "bank"] as const),
});

const withdrawSchema = z.object({
  amount: z.coerce.number().min(20, "Minimum withdrawal is $20"),
  method: z.enum(["card", "crypto", "bank"] as const),
});

const QUICK_AMOUNTS = [25, 50, 100, 250, 500];
const TX_ICONS: Record<string, React.ComponentType<any>> = {
  deposit: ArrowDownLeft,
  withdrawal: ArrowUpRight,
  win: TrendingUp,
  wager: ArrowUpRight,
  bonus: Gift,
  cashback: Coins,
  tip_sent: ArrowUpRight,
  tip_received: ArrowDownLeft,
  rain_sent: ArrowUpRight,
  rain_received: ArrowDownLeft,
};

const TX_COLORS: Record<string, string> = {
  deposit: "text-primary",
  win: "text-primary",
  bonus: "text-accent",
  cashback: "text-secondary",
  withdrawal: "text-muted-foreground",
  wager: "text-muted-foreground",
  tip_sent: "text-orange-400",
  tip_received: "text-emerald-400",
  rain_sent: "text-purple-400",
  rain_received: "text-sky-400",
};

const CREDIT_TYPES = new Set(["deposit", "win", "bonus", "cashback", "tip_received", "rain_received"]);

export default function Wallet() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: balance, isLoading: balanceLoading } = useGetWalletBalance({
    query: { queryKey: getGetWalletBalanceQueryKey(), refetchInterval: 10000 }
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
    defaultValues: { amount: 100, method: "card" },
  });

  const withdrawForm = useForm<z.infer<typeof withdrawSchema>>({
    resolver: zodResolver(withdrawSchema),
    defaultValues: { amount: 50, method: "card" },
  });

  const onDeposit = async (data: z.infer<typeof depositSchema>) => {
    try {
      await depositMutation.mutateAsync({ data });
      toast({ title: "Deposit successful", description: `$${data.amount.toFixed(2)} has been added to your account.` });
      depositForm.reset({ amount: 100, method: data.method });
      queryClient.invalidateQueries({ queryKey: getGetWalletBalanceQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListWalletTransactionsQueryKey({ limit: 50 }) });
    } catch (e: any) {
      toast({ title: "Deposit failed", description: e?.response?.data?.error ?? e.message, variant: "destructive" });
    }
  };

  const onWithdraw = async (data: z.infer<typeof withdrawSchema>) => {
    try {
      await withdrawMutation.mutateAsync({ data });
      toast({ title: "Withdrawal submitted", description: `$${data.amount.toFixed(2)} withdrawal is being processed.` });
      withdrawForm.reset({ amount: 50, method: data.method });
      queryClient.invalidateQueries({ queryKey: getGetWalletBalanceQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListWalletTransactionsQueryKey({ limit: 50 }) });
    } catch (e: any) {
      const msg = e?.response?.data?.error ?? e?.message ?? "Withdrawal failed";
      toast({ title: "Withdrawal blocked", description: msg, variant: "destructive" });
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
      toast({ title: "Invalid code", description: e?.response?.data?.error ?? e?.message ?? "Could not redeem promo code", variant: "destructive" });
    }
  };

  const totalBalance = balance
    ? balance.mainBalance + balance.bonusBalance + balance.cashbackBalance
    : 0;

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-black text-white uppercase italic flex items-center gap-2.5">
            <WalletIcon className="w-6 h-6 text-primary" />
            Wallet
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Manage your funds and transactions</p>
        </div>

        {/* Balance Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card className="col-span-2 bg-gradient-to-br from-primary/20 via-card to-card border-primary/30 shadow-lg">
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-2">Available Balance</p>
              {balanceLoading ? (
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              ) : (
                <>
                  <p className="text-4xl font-black text-white font-mono">${balance?.mainBalance.toFixed(2) ?? "0.00"}</p>
                  <p className="text-xs text-muted-foreground mt-2">USD · Withdrawable</p>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 mb-2">
                <Gift className="w-4 h-4 text-accent" />
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Bonus</p>
              </div>
              {balanceLoading ? (
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              ) : (
                <p className="text-2xl font-bold text-accent font-mono">${balance?.bonusBalance.toFixed(2) ?? "0.00"}</p>
              )}
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 mb-2">
                <Coins className="w-4 h-4 text-secondary" />
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Cashback</p>
              </div>
              {balanceLoading ? (
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              ) : (
                <p className="text-2xl font-bold text-secondary font-mono">${balance?.cashbackBalance.toFixed(2) ?? "0.00"}</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: deposit/withdraw + promo */}
          <div className="space-y-4">
            {/* Promo Code */}
            <Card className="bg-card border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Tag className="w-4 h-4 text-accent" />
                  Promo Code
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Input
                    value={promoCode}
                    onChange={e => setPromoCode(e.target.value.toUpperCase())}
                    placeholder="E.g. WELCOME100"
                    className="bg-background border-border font-mono text-sm uppercase tracking-wider"
                    onKeyDown={e => e.key === "Enter" && onRedeemPromo()}
                  />
                  <Button
                    onClick={onRedeemPromo}
                    disabled={redeemMutation.isPending || !promoCode.trim()}
                    size="sm"
                    className="bg-accent hover:bg-accent/90 text-accent-foreground px-4 flex-shrink-0"
                  >
                    {redeemMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Apply"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Deposit / Withdraw Tabs */}
            <Card className="bg-card border-border">
              <Tabs defaultValue="deposit">
                <CardHeader className="pb-0">
                  <TabsList className="w-full grid grid-cols-2 bg-background/50">
                    <TabsTrigger value="deposit" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground gap-1.5">
                      <ArrowDownLeft className="w-4 h-4" /> Deposit
                    </TabsTrigger>
                    <TabsTrigger value="withdraw" className="gap-1.5">
                      <ArrowUpRight className="w-4 h-4" /> Withdraw
                    </TabsTrigger>
                  </TabsList>
                </CardHeader>

                <CardContent className="pt-5">
                  <TabsContent value="deposit" className="mt-0 space-y-4">
                    <form onSubmit={depositForm.handleSubmit(onDeposit)} className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-xs uppercase tracking-wider text-muted-foreground">Payment Method</Label>
                        <Select
                          onValueChange={(val: any) => depositForm.setValue("method", val)}
                          defaultValue="card"
                        >
                          <SelectTrigger className="bg-background border-border h-11">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="card">💳 Credit / Debit Card</SelectItem>
                            <SelectItem value="crypto">₿ Cryptocurrency</SelectItem>
                            <SelectItem value="bank">🏦 Bank Transfer</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs uppercase tracking-wider text-muted-foreground">Amount (USD)</Label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                          <Input
                            type="number"
                            step="1"
                            min="10"
                            className="pl-7 bg-background border-border h-12 text-lg font-bold font-mono"
                            {...depositForm.register("amount")}
                          />
                        </div>
                        {depositForm.formState.errors.amount && (
                          <p className="text-xs text-destructive">{depositForm.formState.errors.amount.message}</p>
                        )}
                        <div className="grid grid-cols-5 gap-1">
                          {QUICK_AMOUNTS.map(amt => (
                            <button
                              key={amt}
                              type="button"
                              onClick={() => depositForm.setValue("amount", amt)}
                              className="text-xs py-1.5 rounded border border-border bg-background hover:border-primary/40 hover:text-white text-muted-foreground font-mono transition-colors"
                            >
                              ${amt}
                            </button>
                          ))}
                        </div>
                      </div>

                      <Button
                        type="submit"
                        className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-[0_0_20px_rgba(59,130,246,0.3)] hover:shadow-[0_0_30px_rgba(59,130,246,0.5)]"
                        disabled={depositMutation.isPending}
                      >
                        {depositMutation.isPending ? (
                          <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Processing...</>
                        ) : (
                          <><ArrowDownLeft className="w-4 h-4 mr-2" /> Deposit Funds</>
                        )}
                      </Button>
                    </form>
                  </TabsContent>

                  <TabsContent value="withdraw" className="mt-0 space-y-4">
                    <div className="flex items-start gap-2 bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 text-xs text-amber-400">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      <span>Withdrawals are blocked until active bonus wagering requirements are met.</span>
                    </div>

                    <form onSubmit={withdrawForm.handleSubmit(onWithdraw)} className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-xs uppercase tracking-wider text-muted-foreground">Payment Method</Label>
                        <Select
                          onValueChange={(val: any) => withdrawForm.setValue("method", val)}
                          defaultValue="card"
                        >
                          <SelectTrigger className="bg-background border-border h-11">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="card">💳 Credit / Debit Card</SelectItem>
                            <SelectItem value="crypto">₿ Cryptocurrency</SelectItem>
                            <SelectItem value="bank">🏦 Bank Transfer</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs uppercase tracking-wider text-muted-foreground">Amount (USD)</Label>
                          <span className="text-xs text-muted-foreground">
                            Available: <span className="text-white font-bold font-mono">${balance?.mainBalance.toFixed(2) ?? "0.00"}</span>
                          </span>
                        </div>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                          <Input
                            type="number"
                            step="1"
                            min="20"
                            className="pl-7 bg-background border-border h-12 text-lg font-bold font-mono"
                            {...withdrawForm.register("amount")}
                          />
                        </div>
                        {withdrawForm.formState.errors.amount && (
                          <p className="text-xs text-destructive">{withdrawForm.formState.errors.amount.message}</p>
                        )}
                        <button
                          type="button"
                          onClick={() => withdrawForm.setValue("amount", balance?.mainBalance ?? 0)}
                          className="text-xs text-primary hover:underline"
                        >
                          Withdraw max
                        </button>
                      </div>

                      <Button
                        type="submit"
                        variant="outline"
                        className="w-full h-12 border-border hover:border-primary/50 font-bold"
                        disabled={withdrawMutation.isPending}
                      >
                        {withdrawMutation.isPending ? (
                          <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Processing...</>
                        ) : (
                          <><ArrowUpRight className="w-4 h-4 mr-2" /> Request Withdrawal</>
                        )}
                      </Button>
                    </form>
                  </TabsContent>
                </CardContent>
              </Tabs>
            </Card>
          </div>

          {/* Right: Transaction history */}
          <div className="lg:col-span-2">
            <Card className="bg-card border-border h-full flex flex-col">
              <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-border flex-shrink-0">
                <CardTitle className="text-base flex items-center gap-2">
                  <History className="w-4 h-4 text-primary" />
                  Transaction History
                </CardTitle>
                <Badge variant="secondary" className="text-xs bg-background text-muted-foreground">
                  {transactionsData?.total ?? 0} total
                </Badge>
              </CardHeader>
              <CardContent className="p-0 flex-1 overflow-auto">
                {txLoading ? (
                  <div className="flex items-center justify-center p-12">
                    <Loader2 className="w-7 h-7 animate-spin text-primary" />
                  </div>
                ) : !transactionsData?.transactions.length ? (
                  <div className="flex flex-col items-center justify-center p-12 text-muted-foreground">
                    <History className="w-10 h-10 mb-3 opacity-30" />
                    <p className="font-medium">No transactions yet</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border/60">
                    {transactionsData.transactions.map(tx => {
                      const isCredit = CREDIT_TYPES.has(tx.type);
                      const Icon = TX_ICONS[tx.type] ?? Coins;
                      const color = TX_COLORS[tx.type] ?? "text-muted-foreground";
                      return (
                        <div key={tx.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/20 transition-colors">
                          <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0", isCredit ? "bg-primary/10" : "bg-muted/30")}>
                            <Icon className={cn("w-4 h-4", color)} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-white capitalize">{tx.type}</p>
                            {tx.description && (
                              <p className="text-xs text-muted-foreground truncate">{tx.description}</p>
                            )}
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className={cn("font-bold font-mono text-sm", color)}>
                              {isCredit ? "+" : "−"}${tx.amount.toFixed(2)}
                            </p>
                            <div className="flex items-center justify-end gap-1 mt-0.5">
                              <StatusIcon status={tx.status} />
                              <span className="text-[10px] text-muted-foreground capitalize">{tx.status}</span>
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground flex-shrink-0 hidden sm:block min-w-[80px] text-right">
                            {new Date(tx.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}

function StatusIcon({ status }: { status: string }) {
  if (status === "completed") return <CheckCircle className="w-3 h-3 text-primary" />;
  if (status === "pending") return <Clock className="w-3 h-3 text-accent" />;
  return <XCircle className="w-3 h-3 text-destructive" />;
}
