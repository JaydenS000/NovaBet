import { MainLayout } from "@/components/layout/main-layout";
import { 
  useGetProfile, 
  getGetProfileQueryKey,
  useUpdateProfile,
  useGetKycStatus,
  getGetKycStatusQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { 
  Loader2, Mail, Calendar, Activity, Coins, ArrowUpRight, ArrowDownLeft, 
  ShieldCheck, Gamepad2, User, Crown, Edit3, Lock, Eye, EyeOff, LogOut, RefreshCw
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const profileSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters").optional(),
  avatarUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(6, "New password must be at least 6 characters"),
  confirmPassword: z.string().min(1, "Please confirm your password"),
}).refine(data => data.newPassword === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

async function changePassword(data: { currentPassword: string; newPassword: string }) {
  const token = localStorage.getItem("auth_token");
  const res = await fetch("/api/auth/change-password", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Failed to change password");
  }
  return res.json();
}

export default function Profile() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, logout } = useAuth();
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [changingPw, setChangingPw] = useState(false);

  const { data: profile, isLoading } = useGetProfile({
    query: { queryKey: getGetProfileQueryKey() }
  });

  const { data: kycData } = useGetKycStatus({
    query: { queryKey: getGetKycStatusQueryKey(), enabled: !!user }
  });

  const updateMutation = useUpdateProfile();

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { username: "", avatarUrl: "" },
  });

  const pwForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const initializedRef = useRef<number | null>(null);

  useEffect(() => {
    if (profile && profile.id !== initializedRef.current) {
      form.reset({ username: profile.username, avatarUrl: profile.avatarUrl || "" });
      initializedRef.current = profile.id;
    }
  }, [profile, form]);

  const onSubmit = async (data: z.infer<typeof profileSchema>) => {
    try {
      await updateMutation.mutateAsync({ data });
      toast({ title: "Profile Updated", description: "Your changes have been saved successfully." });
      queryClient.invalidateQueries({ queryKey: getGetProfileQueryKey() });
    } catch (e: any) {
      toast({ title: "Update Failed", description: e.message, variant: "destructive" });
    }
  };

  const onPasswordChange = async (data: z.infer<typeof passwordSchema>) => {
    setChangingPw(true);
    try {
      await changePassword({ currentPassword: data.currentPassword, newPassword: data.newPassword });
      toast({ title: "Password Changed", description: "Your password has been updated successfully." });
      pwForm.reset();
    } catch (e: any) {
      toast({ title: "Password Change Failed", description: e.message, variant: "destructive" });
    } finally {
      setChangingPw(false);
    }
  };

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center p-8 min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  if (!profile) return null;

  const stats = [
    { icon: Coins, label: "Total Wagered", value: `$${profile.totalWagered.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, color: "text-primary", iconBg: "bg-primary/10" },
    { icon: Gamepad2, label: "Games Played", value: profile.gamesPlayed.toLocaleString(), color: "text-blue-400", iconBg: "bg-blue-500/10" },
    { icon: ArrowDownLeft, label: "Total Deposited", value: `$${profile.totalDeposited.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, color: "text-emerald-400", iconBg: "bg-emerald-500/10" },
    { icon: ArrowUpRight, label: "Total Withdrawn", value: `$${profile.totalWithdrawn.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, color: "text-muted-foreground", iconBg: "bg-white/5" },
  ];

  return (
    <MainLayout>
      <div className="space-y-6 max-w-5xl mx-auto pb-8">
        {/* Profile header banner */}
        <div className="relative rounded-2xl overflow-hidden border border-border/60 bg-card h-32 md:h-44">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/15 via-transparent to-indigo-500/10" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_50%,_rgba(59,130,246,0.1),_transparent_60%)]" />
          {profile.vipTier && (
            <div className="absolute top-4 right-4">
              <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 gap-1.5">
                <Crown className="w-3 h-3" /> {profile.vipTier}
              </Badge>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 -mt-16 relative z-10 px-4 md:px-0">
          {/* Left column */}
          <div className="space-y-5">
            {/* Avatar card */}
            <div className="rounded-xl border border-border/60 bg-card p-5">
              <div className="flex items-start gap-4">
                <Avatar className="w-16 h-16 border-2 border-primary/20 flex-shrink-0 ring-4 ring-background">
                  <AvatarImage src={profile.avatarUrl || ""} />
                  <AvatarFallback className="bg-primary/15 text-primary text-xl font-black">
                    {profile.username.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0 pt-1">
                  <p className="font-black text-lg text-white truncate">{profile.username}</p>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                    <Mail className="w-3 h-3" /> <span className="truncate">{profile.email}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                    <Calendar className="w-3 h-3" /> Joined {new Date(profile.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
                  </div>
                </div>
              </div>

              {profile.vipTier && (
                <div className="mt-4 flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                  <ShieldCheck className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <span className="text-xs font-semibold text-amber-400">{profile.vipTier} Member</span>
                </div>
              )}
            </div>

            {/* Edit Details */}
            <div className="rounded-xl border border-border/60 bg-card p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-primary" />
                <p className="font-semibold text-white text-sm">Edit Profile</p>
              </div>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
                <div className="space-y-1.5">
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Username</Label>
                  <Input
                    className="bg-background border-border h-10 text-sm focus-visible:ring-primary/40"
                    {...form.register("username")}
                  />
                  {form.formState.errors.username && <p className="text-xs text-destructive">{form.formState.errors.username.message}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Avatar URL</Label>
                  <Input
                    className="bg-background border-border h-10 text-sm focus-visible:ring-primary/40"
                    placeholder="https://..."
                    {...form.register("avatarUrl")}
                  />
                  {form.formState.errors.avatarUrl && <p className="text-xs text-destructive">{form.formState.errors.avatarUrl.message}</p>}
                </div>
                <Button
                  type="submit"
                  className="w-full bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 hover:border-primary/40 font-semibold h-10"
                  disabled={updateMutation.isPending || !form.formState.isDirty}
                >
                  {updateMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Save Changes
                </Button>
              </form>
            </div>

            {/* Security Settings */}
            <div className="rounded-xl border border-border/60 bg-card p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-primary" />
                <p className="font-semibold text-white text-sm">Security</p>
              </div>

              <form onSubmit={pwForm.handleSubmit(onPasswordChange)} className="space-y-3">
                <div className="space-y-1.5">
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Current Password</Label>
                  <div className="relative">
                    <Input
                      type={showCurrentPw ? "text" : "password"}
                      className="bg-background border-border h-10 text-sm focus-visible:ring-primary/40 pr-10"
                      placeholder="••••••••"
                      {...pwForm.register("currentPassword")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPw(!showCurrentPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white transition-colors"
                    >
                      {showCurrentPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {pwForm.formState.errors.currentPassword && <p className="text-xs text-destructive">{pwForm.formState.errors.currentPassword.message}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">New Password</Label>
                  <div className="relative">
                    <Input
                      type={showNewPw ? "text" : "password"}
                      className="bg-background border-border h-10 text-sm focus-visible:ring-primary/40 pr-10"
                      placeholder="Min. 6 characters"
                      {...pwForm.register("newPassword")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw(!showNewPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white transition-colors"
                    >
                      {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {pwForm.formState.errors.newPassword && <p className="text-xs text-destructive">{pwForm.formState.errors.newPassword.message}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Confirm New Password</Label>
                  <Input
                    type="password"
                    className="bg-background border-border h-10 text-sm focus-visible:ring-primary/40"
                    placeholder="Repeat new password"
                    {...pwForm.register("confirmPassword")}
                  />
                  {pwForm.formState.errors.confirmPassword && <p className="text-xs text-destructive">{pwForm.formState.errors.confirmPassword.message}</p>}
                </div>
                <Button
                  type="submit"
                  className="w-full bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 hover:border-primary/40 font-semibold h-10"
                  disabled={changingPw}
                >
                  {changingPw && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  <Lock className="w-3.5 h-3.5 mr-1.5" />
                  Change Password
                </Button>
              </form>

              <Separator className="bg-border/50" />

              <div className="space-y-2">
                <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Session</p>
                <Button
                  variant="outline"
                  className="w-full border-destructive/30 text-destructive hover:bg-destructive/10 hover:border-destructive/50 h-9 text-sm font-medium"
                  onClick={() => {
                    logout();
                  }}
                >
                  <LogOut className="w-3.5 h-3.5 mr-1.5" />
                  Sign Out
                </Button>
              </div>
            </div>
          </div>

          {/* Right column */}
          <div className="md:col-span-2 space-y-5">
            {/* Stats grid */}
            <div className="rounded-xl border border-border/60 bg-card p-5">
              <div className="flex items-center gap-2 mb-5">
                <Activity className="w-4 h-4 text-primary" />
                <p className="font-semibold text-white">Lifetime Statistics</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {stats.map((stat) => (
                  <div key={stat.label} className="rounded-xl bg-background/60 border border-border/40 p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0", stat.iconBg)}>
                        <stat.icon className={cn("w-3.5 h-3.5", stat.color)} />
                      </div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground/70 font-semibold">{stat.label}</p>
                    </div>
                    <p className={cn("text-xl font-black tabular-nums", stat.color)}>{stat.value}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Account info */}
            <div className="rounded-xl border border-border/60 bg-card p-5">
              <div className="flex items-center gap-2 mb-5">
                <User className="w-4 h-4 text-primary" />
                <p className="font-semibold text-white">Account Details</p>
              </div>
              <div className="space-y-0">
                {[
                  { label: "Account ID", value: `#${profile.id}` },
                  { label: "Email Address", value: profile.email },
                  { label: "Role", value: profile.role?.replace("_", " ") ?? "Player" },
                  { label: "VIP Tier", value: profile.vipTier ?? "Bronze" },
                  { label: "Member Since", value: new Date(profile.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) },
                ].map(item => (
                  <div key={item.label} className="flex items-center justify-between py-3 border-b border-border/30 last:border-0">
                    <p className="text-sm text-muted-foreground">{item.label}</p>
                    <p className="text-sm font-medium text-white capitalize">{item.value}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* KYC Status */}
            {(() => {
              const kycStatus = kycData?.kycStatus ?? "not_started";
              const submissions = kycData?.submissions ?? [];
              const getDocStatus = (type: string) => submissions.find((s) => s.documentType === type)?.status;

              const kycBadge = kycStatus === "approved"
                ? <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/25 text-xs">Verified</Badge>
                : kycStatus === "pending"
                  ? <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/25 text-xs">Under Review</Badge>
                  : kycStatus === "rejected"
                    ? <Badge className="bg-red-500/15 text-red-400 border-red-500/25 text-xs">Action Required</Badge>
                    : <Badge className="bg-muted/30 text-muted-foreground border-border text-xs">Not Started</Badge>;

              const docSteps = [
                { key: "government_id", label: "Government ID" },
                { key: "proof_of_address", label: "Proof of Address" },
                { key: "selfie", label: "Selfie" },
              ];

              const buttonLabel = kycStatus === "not_started" ? "Start Verification" : "Manage Documents";

              return (
                <div className="rounded-xl border border-border/60 bg-card p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-primary" />
                      <p className="font-semibold text-white">Identity Verification (KYC)</p>
                    </div>
                    {kycBadge}
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">
                    Verify your identity to unlock higher withdrawal limits and full account features.
                    Required for withdrawals above $2,000.
                  </p>
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    {docSteps.map((step, i) => {
                      const docStatus = getDocStatus(step.key);
                      const dotColor = docStatus === "approved" ? "bg-emerald-400" : docStatus === "rejected" ? "bg-red-400" : docStatus === "pending" ? "bg-amber-400" : "bg-muted-foreground/30";
                      const textColor = docStatus === "approved" ? "text-emerald-400" : docStatus === "rejected" ? "text-red-400" : docStatus === "pending" ? "text-amber-400" : "text-muted-foreground";
                      return (
                        <div key={step.key} className="rounded-lg bg-background/50 border border-border/40 p-3 text-center">
                          <div className={`w-6 h-6 rounded-full border flex items-center justify-center mx-auto mb-2 ${docStatus ? dotColor + "/20 border-" + dotColor.replace("bg-", "") + "/30" : "bg-muted/50 border-border"}`}>
                            <span className={`text-xs font-bold ${textColor}`}>{i + 1}</span>
                          </div>
                          <p className={`text-[11px] leading-tight ${textColor}`}>{step.label}</p>
                        </div>
                      );
                    })}
                  </div>
                  <Button
                    className="w-full bg-primary text-primary-foreground font-semibold h-10"
                    onClick={() => window.location.href = "/kyc-verification"}
                  >
                    <ShieldCheck className="w-4 h-4 mr-2" />
                    {buttonLabel}
                  </Button>
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
