import { MainLayout } from "@/components/layout/main-layout";
import { 
  useGetProfile, 
  getGetProfileQueryKey,
  useUpdateProfile
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, User, Mail, Calendar, Activity, Coins, ArrowUpRight, ArrowDownLeft, ShieldCheck, Gamepad2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";

const profileSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters").optional(),
  avatarUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
});

export default function Profile() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: profile, isLoading } = useGetProfile({
    query: { queryKey: getGetProfileQueryKey() }
  });

  const updateMutation = useUpdateProfile();

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { username: "", avatarUrl: "" },
  });

  const initializedRef = useRef<number | null>(null);

  useEffect(() => {
    if (profile && profile.id !== initializedRef.current) {
      form.reset({
        username: profile.username,
        avatarUrl: profile.avatarUrl || "",
      });
      initializedRef.current = profile.id;
    }
  }, [profile, form]);

  const onSubmit = async (data: z.infer<typeof profileSchema>) => {
    try {
      await updateMutation.mutateAsync({ data });
      toast({ title: "Profile updated", description: "Your changes have been saved." });
      queryClient.invalidateQueries({ queryKey: getGetProfileQueryKey() });
    } catch (e: any) {
      toast({ title: "Update failed", description: e.message, variant: "destructive" });
    }
  };

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex-1 flex items-center justify-center p-8 min-h-[50vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  if (!profile) return null;

  return (
    <MainLayout>
      <div className="flex flex-col gap-6 p-4 md:p-8 max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <User className="w-8 h-8 text-primary" />
          My Profile
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1 space-y-6">
            <Card className="bg-card border-border overflow-hidden">
              <div className="h-24 bg-gradient-to-r from-sidebar-primary to-sidebar-accent relative">
                {profile.vipTier && (
                  <div className="absolute top-4 right-4 bg-black/50 backdrop-blur text-accent px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> {profile.vipTier}
                  </div>
                )}
              </div>
              <CardContent className="pt-0 relative px-6 pb-6">
                <Avatar className="w-24 h-24 border-4 border-card -mt-12 mb-4 bg-background">
                  <AvatarImage src={profile.avatarUrl || ""} />
                  <AvatarFallback className="text-2xl text-primary">{profile.username.substring(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="space-y-1 mb-6">
                  <h2 className="text-xl font-bold text-white">{profile.username}</h2>
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Mail className="w-4 h-4 mr-2" /> {profile.email}
                  </div>
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Calendar className="w-4 h-4 mr-2" /> Joined {new Date(profile.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-lg">Edit Details</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Username</Label>
                    <Input className="bg-background border-border" {...form.register("username")} />
                    {form.formState.errors.username && <p className="text-xs text-destructive">{form.formState.errors.username.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Avatar URL (optional)</Label>
                    <Input className="bg-background border-border" placeholder="https://..." {...form.register("avatarUrl")} />
                    {form.formState.errors.avatarUrl && <p className="text-xs text-destructive">{form.formState.errors.avatarUrl.message}</p>}
                  </div>
                  <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90" disabled={updateMutation.isPending || !form.formState.isDirty}>
                    {updateMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Save Changes
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          <div className="md:col-span-2 space-y-6">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-primary" />
                  Lifetime Statistics
                </CardTitle>
                <CardDescription>Your comprehensive betting history on NovaBet</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-background border border-border p-4 rounded-xl">
                    <div className="flex items-center gap-2 text-muted-foreground mb-2">
                      <Coins className="w-4 h-4 text-primary" />
                      <span className="text-sm font-medium uppercase tracking-wider">Total Wagered</span>
                    </div>
                    <span className="text-2xl font-bold text-white font-mono">${profile.totalWagered.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                  </div>
                  
                  <div className="bg-background border border-border p-4 rounded-xl">
                    <div className="flex items-center gap-2 text-muted-foreground mb-2">
                      <Gamepad2 className="w-4 h-4 text-secondary" />
                      <span className="text-sm font-medium uppercase tracking-wider">Games Played</span>
                    </div>
                    <span className="text-2xl font-bold text-white font-mono">{profile.gamesPlayed.toLocaleString()}</span>
                  </div>
                  
                  <div className="bg-background border border-border p-4 rounded-xl">
                    <div className="flex items-center gap-2 text-muted-foreground mb-2">
                      <ArrowDownLeft className="w-4 h-4 text-emerald-500" />
                      <span className="text-sm font-medium uppercase tracking-wider">Total Deposits</span>
                    </div>
                    <span className="text-xl font-bold text-emerald-500 font-mono">${profile.totalDeposited.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                  </div>
                  
                  <div className="bg-background border border-border p-4 rounded-xl">
                    <div className="flex items-center gap-2 text-muted-foreground mb-2">
                      <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm font-medium uppercase tracking-wider">Total Withdrawn</span>
                    </div>
                    <span className="text-xl font-bold text-white font-mono">${profile.totalWithdrawn.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
