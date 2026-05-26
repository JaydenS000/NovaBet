import { useState } from "react";
import { MainLayout } from "@/components/layout/main-layout";
import {
  useGetActiveSeed,
  useGetFairHistory,
  getGetActiveSeedQueryKey,
  getGetFairHistoryQueryKey,
  verifyFairness,
  rotateClientSeed,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Shield, CheckCircle2, XCircle, RefreshCw, Loader2, Lock, Unlock,
  Hash, Dices, ChevronRight, Copy, Check, HelpCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { format } from "date-fns";

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button onClick={copy} className="ml-2 text-muted-foreground hover:text-foreground transition-colors">
      {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
    </button>
  );
}

function MonoField({ label, value, blur }: { label: string; value: string; blur?: boolean }) {
  const [show, setShow] = useState(!blur);
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted-foreground uppercase tracking-wider">{label}</span>
        {blur && (
          <button onClick={() => setShow(v => !v)} className="text-xs text-accent hover:underline">
            {show ? "Hide" : "Reveal"}
          </button>
        )}
      </div>
      <div className="flex items-center bg-background rounded-md border border-border px-3 py-2">
        <code className={`text-xs text-foreground flex-1 truncate font-mono ${!show ? "blur-sm select-none" : ""}`}>
          {value}
        </code>
        {show && <CopyButton text={value} />}
      </div>
    </div>
  );
}

export default function ProvablyFair() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: activeSeed, isLoading: seedLoading } = useGetActiveSeed({
    query: { queryKey: getGetActiveSeedQueryKey(), enabled: !!user }
  });
  const { data: historyData, isLoading: histLoading } = useGetFairHistory({ limit: 20 }, {
    query: { queryKey: getGetFairHistoryQueryKey({ limit: 20 }), enabled: !!user }
  });

  const [newClientSeed, setNewClientSeed] = useState("");
  const [rotating, setRotating] = useState(false);

  const [verifyForm, setVerifyForm] = useState({
    serverSeed: "",
    clientSeed: "",
    nonce: "0",
    gameType: "dice",
  });
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<null | {
    isValid: boolean;
    computedHash: string;
    outcome: number;
    explanation: string;
  }>(null);

  async function handleRotate() {
    const seed = newClientSeed.trim() || generateRandom();
    setRotating(true);
    try {
      await rotateClientSeed({ clientSeed: seed });
      await queryClient.invalidateQueries({ queryKey: getGetActiveSeedQueryKey() });
      await queryClient.invalidateQueries({ queryKey: getGetFairHistoryQueryKey({ limit: 20 }) });
      setNewClientSeed("");
      toast({ title: "Client seed rotated", description: "Previous server seed is now revealed in your history." });
    } catch {
      toast({ title: "Error", description: "Could not rotate seed", variant: "destructive" });
    } finally {
      setRotating(false);
    }
  }

  async function handleVerify() {
    setVerifying(true);
    setVerifyResult(null);
    try {
      const result = await verifyFairness({
        serverSeed: verifyForm.serverSeed.trim(),
        clientSeed: verifyForm.clientSeed.trim(),
        nonce: parseInt(verifyForm.nonce, 10) || 0,
        gameType: verifyForm.gameType,
      });
      setVerifyResult({ ...result, explanation: result.explanation ?? "" });
    } catch {
      toast({ title: "Verification failed", description: "Check your inputs", variant: "destructive" });
    } finally {
      setVerifying(false);
    }
  }

  function generateRandom() {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return Array.from(arr).map(b => b.toString(16).padStart(2, "0")).join("");
  }

  function fillFromHistory(record: { serverSeed?: string | null; clientSeed: string; nonce: number }) {
    if (!record.serverSeed) {
      toast({ title: "Seed not yet revealed", description: "Rotate your seed first to reveal the server seed.", variant: "destructive" });
      return;
    }
    setVerifyForm(v => ({
      ...v,
      serverSeed: record.serverSeed ?? "",
      clientSeed: record.clientSeed,
      nonce: String(record.nonce),
    }));
    document.getElementById("verify-tab")?.click();
  }

  return (
    <MainLayout>
      <div className="flex flex-col gap-8 p-4 md:p-8 max-w-5xl mx-auto">

        {/* Header */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-500/10 border border-green-500/30 flex items-center justify-center">
              <Shield className="w-6 h-6 text-green-400" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white font-serif tracking-tight">Provably Fair</h1>
              <p className="text-muted-foreground text-sm">Verify any NovaBet game result is genuine and unmanipulated</p>
            </div>
          </div>
        </div>

        {/* How it works */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-accent" />
              <CardTitle className="text-base">How Provably Fair Works</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[
                { icon: Lock, title: "1. Server Seed Hash", desc: "Before you play, we commit to a server seed by showing you its SHA-256 hash. We can't change it later." },
                { icon: Dices, title: "2. Your Client Seed", desc: "You contribute your own seed, which you can change at any time before placing a bet." },
                { icon: Hash, title: "3. HMAC-SHA256", desc: "Result = HMAC-SHA256(serverSeed, clientSeed:nonce). Neither party can predict it in advance." },
                { icon: Unlock, title: "4. Verify After", desc: "After rotating seeds, the server seed is revealed. Paste it here to confirm the outcome matches." },
              ].map(({ icon: Icon, title, desc }) => (
                <div key={title} className="flex flex-col gap-2 p-3 rounded-lg bg-muted/30 border border-border">
                  <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-accent" />
                  </div>
                  <p className="text-sm font-semibold text-foreground">{title}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="seeds">
          <TabsList className="grid grid-cols-3 bg-muted/50 w-full">
            <TabsTrigger value="seeds">Active Seeds</TabsTrigger>
            <TabsTrigger value="verify" id="verify-tab">Verify Result</TabsTrigger>
            <TabsTrigger value="history">Seed History</TabsTrigger>
          </TabsList>

          {/* Active Seeds Tab */}
          <TabsContent value="seeds" className="mt-4">
            {!user ? (
              <Card className="bg-card border-border">
                <CardContent className="p-8 text-center text-muted-foreground">
                  <Shield className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p>Sign in to view your active seeds</p>
                </CardContent>
              </Card>
            ) : seedLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="bg-card border-border">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Lock className="w-4 h-4 text-green-400" />
                      Current Server Seed (Hashed)
                    </CardTitle>
                    <CardDescription>The actual seed is hidden until you rotate. After rotating, it appears in your history so you can verify it.</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    <MonoField label="Server Seed Hash (SHA-256)" value={activeSeed?.serverSeedHash ?? "—"} />
                    <div className="flex gap-4 text-sm text-muted-foreground">
                      <span>Nonce: <strong className="text-foreground">{activeSeed?.nonce ?? 0}</strong></span>
                      <span>Total bets: <strong className="text-foreground">{activeSeed?.totalBets ?? 0}</strong></span>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-card border-border">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Dices className="w-4 h-4 text-accent" />
                      Your Client Seed
                    </CardTitle>
                    <CardDescription>Changing your client seed will reveal the previous server seed for verification.</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4">
                    <MonoField label="Active Client Seed" value={activeSeed?.clientSeed ?? "—"} />
                    <div className="flex flex-col gap-2">
                      <Label className="text-xs text-muted-foreground uppercase tracking-wider">New Client Seed (leave blank to generate)</Label>
                      <div className="flex gap-2">
                        <Input
                          value={newClientSeed}
                          onChange={e => setNewClientSeed(e.target.value)}
                          placeholder="Enter custom seed or leave blank"
                          className="bg-background font-mono text-xs"
                          maxLength={64}
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          className="shrink-0"
                          onClick={() => setNewClientSeed(generateRandom())}
                          title="Generate random seed"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </Button>
                      </div>
                      <Button
                        onClick={handleRotate}
                        disabled={rotating}
                        className="bg-accent hover:bg-accent/90 text-black font-semibold"
                      >
                        {rotating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                        Rotate Client Seed
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>

          {/* Verify Tab */}
          <TabsContent value="verify" className="mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="text-base">Enter Game Seeds</CardTitle>
                  <CardDescription>After rotating, copy the revealed server seed from history and paste it here.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <Label>Server Seed <span className="text-muted-foreground">(revealed after rotation)</span></Label>
                    <Input
                      value={verifyForm.serverSeed}
                      onChange={e => setVerifyForm(v => ({ ...v, serverSeed: e.target.value }))}
                      placeholder="64-char hex seed"
                      className="bg-background font-mono text-xs"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label>Client Seed</Label>
                    <Input
                      value={verifyForm.clientSeed}
                      onChange={e => setVerifyForm(v => ({ ...v, clientSeed: e.target.value }))}
                      placeholder="Your client seed"
                      className="bg-background font-mono text-xs"
                    />
                  </div>
                  <div className="flex gap-3">
                    <div className="flex flex-col gap-1.5 flex-1">
                      <Label>Nonce</Label>
                      <Input
                        value={verifyForm.nonce}
                        onChange={e => setVerifyForm(v => ({ ...v, nonce: e.target.value }))}
                        placeholder="0"
                        type="number"
                        min={0}
                        className="bg-background"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5 flex-1">
                      <Label>Game Type</Label>
                      <select
                        value={verifyForm.gameType}
                        onChange={e => setVerifyForm(v => ({ ...v, gameType: e.target.value }))}
                        className="bg-background border border-input rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                      >
                        <option value="dice">Dice</option>
                        <option value="crash">Crash</option>
                        <option value="mines">Mines</option>
                        <option value="slots">Slots</option>
                      </select>
                    </div>
                  </div>
                  <Button
                    onClick={handleVerify}
                    disabled={verifying || !verifyForm.serverSeed || !verifyForm.clientSeed}
                    className="bg-green-600 hover:bg-green-500 font-semibold"
                  >
                    {verifying ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                    Verify Result
                  </Button>
                </CardContent>
              </Card>

              <Card className={`border ${verifyResult ? (verifyResult.isValid ? "border-green-500/40 bg-green-950/20" : "border-red-500/40 bg-red-950/20") : "border-border bg-card"}`}>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    {verifyResult ? (
                      verifyResult.isValid
                        ? <><CheckCircle2 className="w-4 h-4 text-green-400" /> Verification Passed</>
                        : <><XCircle className="w-4 h-4 text-red-400" /> Verification Failed</>
                    ) : (
                      <><Hash className="w-4 h-4 text-muted-foreground" /> Result Will Appear Here</>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {!verifyResult ? (
                    <div className="text-sm text-muted-foreground text-center py-8">
                      Fill in the form and click Verify Result
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <div className={`text-center py-3 rounded-lg font-bold text-lg ${verifyResult.isValid ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}>
                        {verifyResult.isValid ? "✓ This result is genuine" : "✗ Hash mismatch — result may be tampered"}
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Outcome Value</span>
                          <strong className="text-accent font-mono">{verifyResult.outcome.toFixed(2)}</strong>
                        </div>
                        <div className="pt-2 border-t border-border">
                          <p className="text-xs text-muted-foreground leading-relaxed">{verifyResult.explanation}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Computed Hash (SHA-256 of server seed)</p>
                          <code className="text-xs font-mono text-foreground/70 break-all block bg-muted/30 rounded p-2">{verifyResult.computedHash}</code>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="mt-4">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-base">Seed History</CardTitle>
                <CardDescription>
                  {historyData?.total ?? 0} revealed seeds — click any row to auto-fill the verifier
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {!user ? (
                  <p className="text-muted-foreground text-sm text-center py-8">Sign in to see your history</p>
                ) : histLoading ? (
                  <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
                ) : !historyData?.records?.length ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Unlock className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No revealed seeds yet. Rotate your client seed to reveal the current server seed.</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border hover:bg-transparent">
                        <TableHead className="text-xs text-muted-foreground">Date</TableHead>
                        <TableHead className="text-xs text-muted-foreground">Server Seed</TableHead>
                        <TableHead className="text-xs text-muted-foreground">Client Seed</TableHead>
                        <TableHead className="text-xs text-muted-foreground">Nonce</TableHead>
                        <TableHead className="text-xs text-muted-foreground">Status</TableHead>
                        <TableHead className="text-xs text-muted-foreground"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {historyData.records.map(record => (
                        <TableRow key={record.id} className="border-border hover:bg-muted/30 cursor-pointer" onClick={() => fillFromHistory(record)}>
                          <TableCell className="text-xs text-muted-foreground">{format(new Date(record.createdAt), "MMM d, HH:mm")}</TableCell>
                          <TableCell>
                            <code className="text-xs font-mono text-foreground/80">{record.serverSeed ? `${record.serverSeed.slice(0, 12)}…` : <span className="text-muted-foreground italic">hidden</span>}</code>
                          </TableCell>
                          <TableCell>
                            <code className="text-xs font-mono text-foreground/80">{record.clientSeed.slice(0, 10)}…</code>
                          </TableCell>
                          <TableCell className="text-xs font-mono">{record.nonce}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className={record.isRevealed ? "border-green-500/40 text-green-400 bg-green-500/10" : "border-muted text-muted-foreground"}>
                              {record.isRevealed ? "Revealed" : "Active"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <ChevronRight className="w-4 h-4 text-muted-foreground" />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
