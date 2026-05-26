import { useState, useCallback } from "react";
import { MainLayout } from "@/components/layout/main-layout";
import {
  useGetActiveSeed,
  useGetFairHistory,
  getGetActiveSeedQueryKey,
  getGetFairHistoryQueryKey,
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
  Hash, Dices, ChevronRight, Copy, Check, HelpCircle, Cpu, ArrowRight,
  AlertTriangle, Terminal
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

// ─── Pure browser-side crypto ─────────────────────────────────────────────────

async function sha256hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

async function hmacSha256hex(key: string, message: string): Promise<string> {
  const k = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function hexToOutcome(hex: string): number {
  return (parseInt(hex.slice(0, 8), 16) % 10000) / 100;
}

function deriveCrashPoint(outcome: number): number {
  return Math.max(1.0, Math.floor(100 * (1 / (1 - outcome / 100))) / 100);
}

interface VerifyStep {
  label: string;
  value: string;
  mono?: boolean;
  highlight?: boolean;
}

interface VerifyResult {
  steps: VerifyStep[];
  hmacHash: string;
  computedServerHash: string;
  rawOutcome: number;
  gameOutcome: number | string;
  gameLabel: string;
  isValid: boolean;
  minePositions?: number[];
}

async function clientSideVerify(
  serverSeed: string,
  clientSeed: string,
  nonce: number,
  gameType: string,
  serverSeedHash: string,
): Promise<VerifyResult> {
  const steps: VerifyStep[] = [];

  // Step 1: Hash the server seed to verify commitment
  const computedServerHash = await sha256hex(serverSeed);
  steps.push({
    label: "SHA-256(serverSeed)",
    value: computedServerHash,
    mono: true,
    highlight: computedServerHash === serverSeedHash,
  });

  // Step 2: Compute HMAC-SHA256
  const message = `${clientSeed}:${nonce}`;
  steps.push({ label: "HMAC message", value: message, mono: true });

  const hmacHash = await hmacSha256hex(serverSeed, message);
  steps.push({ label: "HMAC-SHA256(serverSeed, message)", value: hmacHash, mono: true, highlight: true });

  // Step 3: Extract outcome
  const first8 = hmacHash.slice(0, 8);
  const decimal = parseInt(first8, 16);
  const rawOutcome = (decimal % 10000) / 100;
  steps.push({ label: `First 8 hex chars → decimal mod 10000 ÷ 100`, value: `0x${first8} = ${decimal} → ${rawOutcome.toFixed(2)}`, mono: true });

  // Step 4: Game-specific interpretation
  let gameOutcome: number | string = rawOutcome;
  let gameLabel = "";
  let minePositions: number[] | undefined;

  if (gameType === "dice") {
    gameOutcome = rawOutcome;
    gameLabel = `Dice roll: ${rawOutcome.toFixed(2)}`;
    steps.push({ label: "Dice roll (0.00 – 100.00)", value: rawOutcome.toFixed(2), highlight: true });
  } else if (gameType === "crash") {
    const cp = deriveCrashPoint(rawOutcome);
    gameOutcome = cp;
    gameLabel = `Crash point: ${cp.toFixed(2)}x`;
    steps.push({ label: "Crash point = max(1.0, ⌊100 × (1 / (1 − outcome/100))⌋ ÷ 100)", value: `${cp.toFixed(2)}×`, highlight: true });
  } else if (gameType === "mines") {
    // Derive mine positions using successive nonces
    const positions = Array.from({ length: 25 }, (_, i) => i);
    for (let i = positions.length - 1; i > 0; i--) {
      const subHash = await hmacSha256hex(serverSeed, `${clientSeed}:${nonce}:${i}`);
      const j = parseInt(subHash.slice(0, 8), 16) % (i + 1);
      [positions[i], positions[j]] = [positions[j], positions[i]];
    }
    minePositions = positions.slice(0, 3);
    gameOutcome = `Tiles ${minePositions.join(", ")}`;
    gameLabel = `Mine positions (3 mines): ${minePositions.join(", ")}`;
    steps.push({ label: "Mine layout (Fisher-Yates from successive nonces)", value: `Mine tiles: ${minePositions.join(", ")}`, highlight: true });
  } else if (gameType === "prediction") {
    gameOutcome = rawOutcome < 49 ? "🟢 Green" : "🔴 Red";
    gameLabel = `Prediction: ${rawOutcome < 49 ? "Green" : "Red"} (${rawOutcome.toFixed(2)})`;
    steps.push({ label: "Prediction (< 49 = Green, ≥ 49 = Red)", value: `${rawOutcome.toFixed(2)} → ${rawOutcome < 49 ? "Green" : "Red"}`, highlight: true });
  }

  const isValid = computedServerHash === serverSeedHash;

  return { steps, hmacHash, computedServerHash, rawOutcome, gameOutcome, gameLabel, isValid, minePositions };
}

// ─── UI helpers ──────────────────────────────────────────────────────────────

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button onClick={copy} className="ml-2 text-muted-foreground hover:text-foreground transition-colors flex-shrink-0">
      {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
    </button>
  );
}

function MonoField({ label, value, blur, action }: { label: string; value: string; blur?: boolean; action?: React.ReactNode }) {
  const [show, setShow] = useState(!blur);
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted-foreground uppercase tracking-wider">{label}</span>
        <div className="flex items-center gap-2">
          {action}
          {blur && (
            <button onClick={() => setShow(v => !v)} className="text-xs text-primary hover:underline">
              {show ? "Hide" : "Reveal"}
            </button>
          )}
        </div>
      </div>
      <div className="flex items-center bg-background rounded-md border border-border px-3 py-2 min-w-0">
        <code className={cn("text-xs text-foreground flex-1 truncate font-mono", !show && "blur-sm select-none")}>
          {value}
        </code>
        {show && <CopyButton text={value} />}
      </div>
    </div>
  );
}

function DiceVisual({ roll }: { roll: number }) {
  return (
    <div className="mt-4 p-4 bg-background rounded-xl border border-border">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-muted-foreground uppercase tracking-wider">Roll result</span>
        <span className="text-2xl font-black text-white font-mono">{roll.toFixed(2)}</span>
      </div>
      <div className="relative h-3 bg-muted rounded-full overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-red-500/40 via-yellow-500/40 to-green-500/40 rounded-full" />
        <div
          className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white shadow-lg border-2 border-primary transition-all"
          style={{ left: `calc(${roll}% - 8px)` }}
        />
      </div>
      <div className="flex justify-between text-xs text-muted-foreground mt-1.5">
        <span>0</span>
        <span>50</span>
        <span>100</span>
      </div>
    </div>
  );
}

function CrashVisual({ crashPoint }: { crashPoint: number }) {
  const isLow = crashPoint < 1.5;
  const isMid = crashPoint >= 1.5 && crashPoint < 3;
  return (
    <div className="mt-4 p-4 bg-background rounded-xl border border-border">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-muted-foreground uppercase tracking-wider">Crash point</span>
        <span className={cn(
          "text-2xl font-black font-mono",
          isLow ? "text-red-400" : isMid ? "text-yellow-400" : "text-green-400"
        )}>
          {crashPoint.toFixed(2)}×
        </span>
      </div>
      <div className="h-16 bg-muted/30 rounded-lg border border-border relative overflow-hidden flex items-end px-3 pb-2">
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 200 60" preserveAspectRatio="none">
          <path
            d={`M 0 55 Q ${Math.min(crashPoint * 15, 160)} ${55 - Math.min(crashPoint * 12, 50)} ${Math.min(crashPoint * 18, 190)} 5`}
            fill="none"
            stroke={isLow ? "#f87171" : isMid ? "#facc15" : "#4ade80"}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle
            cx={Math.min(crashPoint * 18, 190)}
            cy="5"
            r="4"
            fill={isLow ? "#f87171" : isMid ? "#facc15" : "#4ade80"}
          />
        </svg>
        <span className="relative text-xs text-muted-foreground">0×</span>
      </div>
    </div>
  );
}

function MinesVisual({ minePositions }: { minePositions: number[] }) {
  return (
    <div className="mt-4 p-4 bg-background rounded-xl border border-border">
      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-3">Mine grid (first 3 mines shown)</p>
      <div className="grid grid-cols-5 gap-1.5">
        {Array.from({ length: 25 }, (_, i) => {
          const isMine = minePositions.includes(i);
          return (
            <div
              key={i}
              className={cn(
                "aspect-square rounded-md flex items-center justify-center text-sm border",
                isMine
                  ? "bg-red-500/20 border-red-500/50 text-red-400"
                  : "bg-muted/30 border-border text-muted-foreground/40"
              )}
            >
              {isMine ? "💣" : <span className="text-[10px]">{i + 1}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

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
  const [activeTab, setActiveTab] = useState("seeds");

  const [verifyForm, setVerifyForm] = useState({
    serverSeed: "",
    serverSeedHash: "",
    clientSeed: "",
    nonce: "0",
    gameType: "dice",
  });
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<VerifyResult | null>(null);

  async function handleRotate() {
    const seed = newClientSeed.trim() || generateRandom();
    setRotating(true);
    try {
      await rotateClientSeed({ clientSeed: seed });
      await queryClient.invalidateQueries({ queryKey: getGetActiveSeedQueryKey() });
      await queryClient.invalidateQueries({ queryKey: getGetFairHistoryQueryKey({ limit: 20 }) });
      setNewClientSeed("");
      toast({ title: "Client seed rotated", description: "Previous server seed is now revealed in history." });
    } catch {
      toast({ title: "Error", description: "Could not rotate seed", variant: "destructive" });
    } finally {
      setRotating(false);
    }
  }

  const handleVerify = useCallback(async () => {
    if (!verifyForm.serverSeed.trim() || !verifyForm.clientSeed.trim()) return;
    setVerifying(true);
    setVerifyResult(null);
    try {
      const result = await clientSideVerify(
        verifyForm.serverSeed.trim(),
        verifyForm.clientSeed.trim(),
        parseInt(verifyForm.nonce, 10) || 0,
        verifyForm.gameType,
        verifyForm.serverSeedHash.trim(),
      );
      setVerifyResult(result);
    } catch (e) {
      toast({ title: "Verification error", description: "Check your inputs and try again.", variant: "destructive" });
    } finally {
      setVerifying(false);
    }
  }, [verifyForm, toast]);

  function generateRandom() {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return Array.from(arr).map(b => b.toString(16).padStart(2, "0")).join("");
  }

  function fillFromHistory(record: { serverSeed?: string | null; serverSeedHash: string; clientSeed: string; nonce: number }) {
    if (!record.serverSeed) {
      toast({ title: "Seed not yet revealed", description: "Rotate your seed first to reveal the server seed.", variant: "destructive" });
      return;
    }
    setVerifyForm(v => ({
      ...v,
      serverSeed: record.serverSeed ?? "",
      serverSeedHash: record.serverSeedHash,
      clientSeed: record.clientSeed,
      nonce: String(record.nonce),
    }));
    setVerifyResult(null);
    setActiveTab("verify");
  }

  const canVerify = verifyForm.serverSeed.trim().length > 0 && verifyForm.clientSeed.trim().length > 0;

  return (
    <MainLayout>
      <div className="flex flex-col gap-8 max-w-5xl mx-auto">

        {/* Header */}
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-green-500/20 to-emerald-500/10 border border-green-500/30 flex items-center justify-center flex-shrink-0">
            <Shield className="w-7 h-7 text-green-400" />
          </div>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-3xl font-black tracking-tight text-white uppercase italic">Provably Fair</h1>
              <Badge className="bg-green-500/15 text-green-400 border-green-500/30 text-xs">
                <Cpu className="w-3 h-3 mr-1" />
                Browser-verified
              </Badge>
            </div>
            <p className="text-muted-foreground text-sm mt-1">
              Every game result is cryptographically verifiable. The SHA-256 hash runs entirely in your browser — you never have to trust us.
            </p>
          </div>
        </div>

        {/* How it works */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          {[
            { icon: Lock, label: "Commit", color: "text-blue-400", bg: "bg-blue-400/10 border-blue-400/20", desc: "We publish SHA-256(serverSeed) before the round. We can't change it." },
            { icon: Dices, label: "Your Seed", color: "text-purple-400", bg: "bg-purple-400/10 border-purple-400/20", desc: "You contribute your own client seed. Change it any time before betting." },
            { icon: Hash, label: "HMAC", color: "text-yellow-400", bg: "bg-yellow-400/10 border-yellow-400/20", desc: "Result = HMAC-SHA256(serverSeed, clientSeed:nonce). Neither party controls this." },
            { icon: Unlock, label: "Verify", color: "text-green-400", bg: "bg-green-400/10 border-green-400/20", desc: "After rotating, paste the revealed seed here. Your browser recomputes everything." },
          ].map(({ icon: Icon, label, color, bg, desc }, i) => (
            <div key={label} className={cn("rounded-xl border p-4 flex flex-col gap-2.5 relative", bg)}>
              {i < 3 && (
                <ArrowRight className="w-3 h-3 text-muted-foreground/40 absolute -right-2 top-1/2 -translate-y-1/2 hidden sm:block z-10" />
              )}
              <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center border", bg)}>
                <Icon className={cn("w-4 h-4", color)} />
              </div>
              <p className={cn("text-sm font-bold", color)}>{label}</p>
              <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-3 bg-sidebar border border-border w-full sm:w-auto">
            <TabsTrigger value="seeds" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">Active Seeds</TabsTrigger>
            <TabsTrigger value="verify" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
              Verify Result
            </TabsTrigger>
            <TabsTrigger value="history" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">Seed History</TabsTrigger>
          </TabsList>

          {/* ── Active Seeds ── */}
          <TabsContent value="seeds" className="mt-5">
            {!user ? (
              <Card className="bg-card border-border">
                <CardContent className="p-12 text-center text-muted-foreground">
                  <Shield className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p>Sign in to view your active seeds</p>
                </CardContent>
              </Card>
            ) : seedLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="bg-card border-border">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Lock className="w-4 h-4 text-blue-400" />
                      Server Seed Commitment
                    </CardTitle>
                    <CardDescription>The actual seed is hidden. Only the SHA-256 hash is shown, proving we've committed to an outcome.</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4">
                    <MonoField label="Server Seed Hash (SHA-256)" value={activeSeed?.serverSeedHash ?? "—"} />
                    <div className="flex gap-6 text-sm text-muted-foreground bg-background rounded-lg border border-border px-4 py-3">
                      <div>
                        <div className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">Nonce</div>
                        <div className="font-bold text-white font-mono">{activeSeed?.nonce ?? 0}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">Total Bets</div>
                        <div className="font-bold text-white font-mono">{activeSeed?.totalBets ?? 0}</div>
                      </div>
                    </div>
                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3 text-xs text-blue-300">
                      <strong>Commitment proof:</strong> Copy the hash above, play some games, then rotate. The revealed server seed should hash back to this exact value.
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-card border-border">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Dices className="w-4 h-4 text-purple-400" />
                      Your Client Seed
                    </CardTitle>
                    <CardDescription>Your seed is combined with the server seed to produce results neither party can predict alone.</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4">
                    <MonoField label="Active Client Seed" value={activeSeed?.clientSeed ?? "—"} />
                    <div className="flex flex-col gap-2">
                      <Label className="text-xs text-muted-foreground uppercase tracking-wider">New Client Seed</Label>
                      <div className="flex gap-2">
                        <Input
                          value={newClientSeed}
                          onChange={e => setNewClientSeed(e.target.value)}
                          placeholder="Custom seed or leave blank to generate"
                          className="bg-background font-mono text-xs"
                          maxLength={64}
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          className="shrink-0 border-border"
                          onClick={() => setNewClientSeed(generateRandom())}
                          title="Generate random seed"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    <Button
                      onClick={handleRotate}
                      disabled={rotating}
                      className="bg-primary text-primary-foreground hover:bg-primary/90 font-semibold"
                    >
                      {rotating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                      Rotate Client Seed
                    </Button>
                    <p className="text-xs text-muted-foreground">Rotating reveals the previous server seed so you can verify past results.</p>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>

          {/* ── Verify Result ── */}
          <TabsContent value="verify" className="mt-5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

              {/* Input form */}
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-primary" />
                    Game Seeds
                  </CardTitle>
                  <CardDescription>Enter the seeds from a past game. Grab them from the Seed History tab after rotating.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-sm">Server Seed <span className="text-muted-foreground text-xs">(revealed after rotation)</span></Label>
                    <Input
                      value={verifyForm.serverSeed}
                      onChange={e => setVerifyForm(v => ({ ...v, serverSeed: e.target.value }))}
                      placeholder="64-char hex server seed"
                      className="bg-background font-mono text-xs"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-sm">Server Seed Hash <span className="text-muted-foreground text-xs">(for commitment check)</span></Label>
                    <Input
                      value={verifyForm.serverSeedHash}
                      onChange={e => setVerifyForm(v => ({ ...v, serverSeedHash: e.target.value }))}
                      placeholder="SHA-256 hash of the server seed (optional)"
                      className="bg-background font-mono text-xs"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-sm">Client Seed</Label>
                    <Input
                      value={verifyForm.clientSeed}
                      onChange={e => setVerifyForm(v => ({ ...v, clientSeed: e.target.value }))}
                      placeholder="Your client seed"
                      className="bg-background font-mono text-xs"
                    />
                  </div>
                  <div className="flex gap-3">
                    <div className="flex flex-col gap-1.5 flex-1">
                      <Label className="text-sm">Nonce</Label>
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
                      <Label className="text-sm">Game Type</Label>
                      <select
                        value={verifyForm.gameType}
                        onChange={e => setVerifyForm(v => ({ ...v, gameType: e.target.value }))}
                        className="bg-background border border-input rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring h-10"
                      >
                        <option value="dice">🎲 Dice</option>
                        <option value="crash">📈 Crash</option>
                        <option value="mines">💣 Mines</option>
                        <option value="prediction">🎯 Prediction</option>
                      </select>
                    </div>
                  </div>

                  <Button
                    onClick={handleVerify}
                    disabled={verifying || !canVerify}
                    className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold shadow-[0_0_12px_rgba(59,130,246,0.3)]"
                  >
                    {verifying
                      ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Computing in browser…</>
                      : <><Cpu className="w-4 h-4 mr-2" />Verify in Browser</>
                    }
                  </Button>

                  <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 flex items-start gap-2">
                    <Shield className="w-3.5 h-3.5 text-primary mt-0.5 flex-shrink-0" />
                    <p className="text-xs text-muted-foreground">
                      All computation happens using your browser's native <strong className="text-white">Web Crypto API</strong>. No data is sent to any server during verification.
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Result panel */}
              <div className="flex flex-col gap-4">
                {!verifyResult ? (
                  <Card className="bg-card border-border flex-1">
                    <CardContent className="flex flex-col items-center justify-center h-full py-16 text-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-muted/30 border border-border flex items-center justify-center">
                        <Hash className="w-8 h-8 text-muted-foreground/40" />
                      </div>
                      <div>
                        <p className="text-white font-semibold">Verification result will appear here</p>
                        <p className="text-sm text-muted-foreground mt-1">Enter seeds and click Verify in Browser</p>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <>
                    {/* Pass/Fail banner */}
                    <div className={cn(
                      "rounded-xl border p-4 flex items-center gap-3",
                      verifyResult.isValid
                        ? "bg-green-500/10 border-green-500/30"
                        : verifyForm.serverSeedHash
                        ? "bg-red-500/10 border-red-500/30"
                        : "bg-yellow-500/10 border-yellow-500/30"
                    )}>
                      {verifyResult.isValid ? (
                        <CheckCircle2 className="w-6 h-6 text-green-400 flex-shrink-0" />
                      ) : verifyForm.serverSeedHash ? (
                        <XCircle className="w-6 h-6 text-red-400 flex-shrink-0" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0" />
                      )}
                      <div>
                        <p className={cn(
                          "font-bold",
                          verifyResult.isValid ? "text-green-400" : verifyForm.serverSeedHash ? "text-red-400" : "text-yellow-400"
                        )}>
                          {verifyResult.isValid
                            ? "Server seed matches commitment — result is genuine"
                            : verifyForm.serverSeedHash
                            ? "Hash mismatch — result may be tampered"
                            : "Result computed — no hash provided to check commitment"
                          }
                        </p>
                        <p className="text-sm text-muted-foreground mt-0.5 font-mono">{verifyResult.gameLabel}</p>
                      </div>
                    </div>

                    {/* Game-specific visual */}
                    {verifyForm.gameType === "dice" && typeof verifyResult.gameOutcome === "number" && (
                      <DiceVisual roll={verifyResult.gameOutcome} />
                    )}
                    {verifyForm.gameType === "crash" && typeof verifyResult.gameOutcome === "number" && (
                      <CrashVisual crashPoint={verifyResult.gameOutcome} />
                    )}
                    {verifyForm.gameType === "mines" && verifyResult.minePositions && (
                      <MinesVisual minePositions={verifyResult.minePositions} />
                    )}

                    {/* Step-by-step computation */}
                    <Card className="bg-card border-border">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <Terminal className="w-3.5 h-3.5 text-primary" />
                          Step-by-step computation
                          <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px]">
                            <Cpu className="w-2.5 h-2.5 mr-1" />in browser
                          </Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        {verifyResult.steps.map((step, i) => (
                          <div key={i} className={cn(
                            "rounded-lg border p-3",
                            step.highlight ? "bg-primary/5 border-primary/20" : "bg-background border-border"
                          )}>
                            <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">{step.label}</div>
                            <code className={cn(
                              "text-xs break-all block",
                              step.highlight ? "text-primary font-bold" : "text-foreground/80",
                              step.mono && "font-mono"
                            )}>
                              {step.value}
                            </code>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  </>
                )}
              </div>
            </div>
          </TabsContent>

          {/* ── Seed History ── */}
          <TabsContent value="history" className="mt-5">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Unlock className="w-4 h-4 text-primary" />
                  Revealed Seed History
                </CardTitle>
                <CardDescription>
                  {historyData?.total ?? 0} revealed seeds — click any row to auto-fill the verifier
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {!user ? (
                  <p className="text-muted-foreground text-sm text-center py-8">Sign in to see your history</p>
                ) : histLoading ? (
                  <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
                ) : !historyData?.records?.length ? (
                  <div className="text-center py-12 text-muted-foreground px-6">
                    <Unlock className="w-10 h-10 mx-auto mb-3 opacity-20" />
                    <p className="font-medium text-white">No revealed seeds yet</p>
                    <p className="text-sm mt-1">Rotate your client seed on the Active Seeds tab to reveal the current server seed and begin verifying your game history.</p>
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
                        <TableHead />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {historyData.records.map(record => (
                        <TableRow
                          key={record.id}
                          className="border-border hover:bg-primary/5 cursor-pointer transition-colors"
                          onClick={() => fillFromHistory(record)}
                        >
                          <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                            {format(new Date(record.createdAt), "MMM d, HH:mm")}
                          </TableCell>
                          <TableCell>
                            <code className="text-xs font-mono text-foreground/80">
                              {record.serverSeed
                                ? `${record.serverSeed.slice(0, 14)}…`
                                : <span className="text-muted-foreground italic">hidden</span>
                              }
                            </code>
                          </TableCell>
                          <TableCell>
                            <code className="text-xs font-mono text-foreground/80">{record.clientSeed.slice(0, 10)}…</code>
                          </TableCell>
                          <TableCell className="text-xs font-mono text-muted-foreground">{record.nonce}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className={
                              record.isRevealed
                                ? "border-green-500/40 text-green-400 bg-green-500/10 text-[10px]"
                                : "border-border text-muted-foreground text-[10px]"
                            }>
                              {record.isRevealed ? "Revealed" : "Active"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1 text-xs text-primary opacity-0 group-hover:opacity-100">
                              <span>Verify</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </div>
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
