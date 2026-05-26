import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { Zap, Eye, EyeOff, ArrowRight, Shield, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const registerSchema = z.object({
  username: z.string().min(3, "At least 3 characters").max(20, "Max 20 characters").regex(/^[a-zA-Z0-9_]+$/, "Letters, numbers and underscores only"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "At least 8 characters"),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function Register() {
  const { register } = useAuth();
  const { toast } = useToast();
  const [showPass, setShowPass] = useState(false);
  
  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: "", email: "", password: "" },
  });

  const password = form.watch("password");
  const passwordChecks = [
    { label: "8+ characters", ok: password.length >= 8 },
    { label: "Letter included", ok: /[a-zA-Z]/.test(password) },
    { label: "Number included", ok: /[0-9]/.test(password) },
  ];

  const onSubmit = async (data: RegisterFormValues) => {
    try {
      await register(data);
      toast({ title: "Account created!", description: "Welcome to NovaBet. Your $1,000 demo balance is ready." });
    } catch (error: any) {
      toast({
        title: "Registration failed",
        description: error.message || "Could not create account",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left decorative panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-sidebar border-r border-border flex-col items-center justify-center p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_30%,_rgba(20,200,100,0.08),_transparent)]" />
        <div className="relative z-10 text-center max-w-sm">
          <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center mx-auto mb-6 shadow-[0_0_40px_rgba(20,200,100,0.4)]">
            <Zap className="w-8 h-8 text-black fill-current" />
          </div>
          <h1 className="text-4xl font-black uppercase italic text-white mb-3 tracking-tight">NovaBet</h1>
          <p className="text-muted-foreground text-base leading-relaxed mb-8">Join thousands of players on the most transparent and fair crypto casino.</p>
          <div className="bg-primary/10 border border-primary/20 rounded-2xl p-5 text-left">
            <p className="text-primary font-bold text-sm mb-3 flex items-center gap-2">
              <span className="text-lg">🎁</span> Welcome Bonus
            </p>
            <p className="text-white font-black text-3xl mb-1">100% up to <span className="text-primary">$500</span></p>
            <p className="text-muted-foreground text-sm">On your first deposit, no promo code needed</p>
          </div>
        </div>
      </div>

      {/* Right: register form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8 justify-center">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-[0_0_20px_rgba(20,200,100,0.4)]">
              <Zap className="w-5 h-5 text-black fill-current" />
            </div>
            <span className="text-2xl font-black uppercase italic text-white">NovaBet</span>
          </div>

          <div className="mb-7">
            <h2 className="text-2xl font-bold text-white">Create your account</h2>
            <p className="text-muted-foreground text-sm mt-1">Join free and start playing instantly</p>
          </div>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="username" className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Username</Label>
              <Input
                id="username"
                placeholder="player123"
                className="bg-card border-border text-white h-11 focus-visible:ring-primary/50 focus-visible:border-primary/50"
                {...form.register("username")}
              />
              {form.formState.errors.username && (
                <p className="text-xs text-destructive">{form.formState.errors.username.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                className="bg-card border-border text-white h-11 focus-visible:ring-primary/50 focus-visible:border-primary/50"
                {...form.register("email")}
              />
              {form.formState.errors.email && (
                <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPass ? "text" : "password"}
                  placeholder="8+ characters"
                  className="bg-card border-border text-white h-11 pr-11 focus-visible:ring-primary/50 focus-visible:border-primary/50"
                  {...form.register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white transition-colors"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {password.length > 0 && (
                <div className="flex items-center gap-3 pt-1">
                  {passwordChecks.map(c => (
                    <div key={c.label} className={cn("flex items-center gap-1 text-xs transition-colors", c.ok ? "text-primary" : "text-muted-foreground/50")}>
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{c.label}</span>
                    </div>
                  ))}
                </div>
              )}
              {form.formState.errors.password && (
                <p className="text-xs text-destructive">{form.formState.errors.password.message}</p>
              )}
            </div>

            <Button 
              type="submit" 
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold h-11 shadow-[0_0_20px_rgba(20,200,100,0.25)] gap-2 mt-2"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? (
                <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />Creating account...</span>
              ) : (
                <><span>Create Account</span><ArrowRight className="w-4 h-4" /></>
              )}
            </Button>

            <p className="text-xs text-muted-foreground/50 text-center">
              By registering you confirm you are 18+ and agree to our Terms of Service
            </p>
          </form>

          <div className="mt-4 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="text-primary hover:text-primary/80 underline underline-offset-2 font-semibold transition-colors">
              Sign in
            </Link>
          </div>

          <div className="mt-6 flex items-center justify-center gap-1.5 text-xs text-muted-foreground/50">
            <Shield className="w-3 h-3" />
            <span>256-bit SSL secured · Provably fair</span>
          </div>
        </div>
      </div>
    </div>
  );
}
