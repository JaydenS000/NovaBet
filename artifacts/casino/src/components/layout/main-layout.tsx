import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import { 
  Gamepad2, 
  Wallet, 
  Gift, 
  Crown, 
  Trophy, 
  User, 
  LogOut, 
  Settings,
  MessageSquare,
  Menu,
  ShieldCheck,
  Dribbble,
  Target,
  ChevronDown,
  Zap
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { ChatSidebar } from "@/components/chat/chat-sidebar";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useGetWalletBalance, getGetWalletBalanceQueryKey } from "@workspace/api-client-react";
import { useBetSlip } from "@/lib/bet-slip";
import { BetSlipPanel, FloatingBetSlipButton } from "@/components/bet-slip/bet-slip-panel";
import { cn } from "@/lib/utils";

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const { legs, isOpen, setIsOpen } = useBetSlip();

  const { data: balance } = useGetWalletBalance(
    { query: { queryKey: getGetWalletBalanceQueryKey(), enabled: !!user, refetchInterval: 15000 } }
  );

  const navItems = [
    { section: "Gaming", items: [
      { icon: Gamepad2, label: "Casino", href: "/" },
      { icon: Dribbble, label: "Sportsbook", href: "/sportsbook" },
    ]},
    { section: "Rewards", items: [
      { icon: Gift, label: "Bonuses", href: "/bonuses" },
      { icon: Target, label: "Missions", href: "/missions" },
      { icon: Crown, label: "VIP Club", href: "/vip" },
    ]},
    { section: "Account", items: [
      { icon: Wallet, label: "Wallet", href: "/wallet" },
      { icon: Trophy, label: "Leaderboard", href: "/leaderboard" },
      { icon: ShieldCheck, label: "Provably Fair", href: "/provably-fair" },
    ]}
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-sidebar border-r border-sidebar-border w-64 text-sidebar-foreground">
      {/* Logo */}
      <div className="p-5 flex items-center gap-3 border-b border-sidebar-border">
        <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-[0_0_20px_rgba(20,200,100,0.4)]">
          <Zap className="w-5 h-5 text-black fill-current" />
        </div>
        <span className="text-xl font-black tracking-tight text-white uppercase italic">NovaBet</span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
        {navItems.map((group) => (
          <div key={group.section}>
            <h4 className="px-3 mb-2 text-[10px] font-bold text-muted-foreground uppercase tracking-[0.15em]">
              {group.section}
            </h4>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
                const isSportsbook = item.href === "/sportsbook";
                return (
                  <Link key={item.href} href={item.href} className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 group",
                    isActive
                      ? "bg-primary/15 text-primary font-semibold shadow-sm"
                      : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-white"
                  )}>
                    <item.icon className={cn(
                      "w-[18px] h-[18px] transition-colors",
                      isActive ? "text-primary" : "group-hover:text-white"
                    )} />
                    <span className="text-sm">{item.label}</span>
                    {isSportsbook && legs.length > 0 && (
                      <span className="ml-auto bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                        {legs.length}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {user && (
        <div className="p-3 border-t border-sidebar-border">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <div className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-sidebar-accent/50 cursor-pointer transition-colors group">
                <Avatar className="w-9 h-9 border-2 border-primary/20 flex-shrink-0">
                  <AvatarImage src={user.avatarUrl || ""} />
                  <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                    {user.username.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 overflow-hidden min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{user.username}</p>
                  <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
                </div>
                <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 bg-popover border-popover-border">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-border" />
              <Link href="/profile">
                <DropdownMenuItem className="cursor-pointer hover:bg-accent/10 focus:bg-accent/10">
                  <User className="mr-2 w-4 h-4" />
                  Profile
                </DropdownMenuItem>
              </Link>
              {['admin', 'super_admin'].includes(user.role) && (
                <Link href="/admin">
                  <DropdownMenuItem className="cursor-pointer hover:bg-accent/10 focus:bg-accent/10">
                    <ShieldCheck className="mr-2 w-4 h-4 text-primary" />
                    <span className="text-primary font-medium">Admin Dashboard</span>
                  </DropdownMenuItem>
                </Link>
              )}
              <DropdownMenuSeparator className="bg-border" />
              <DropdownMenuItem className="text-destructive cursor-pointer hover:bg-destructive/10 focus:bg-destructive/10 focus:text-destructive" onClick={() => logout()}>
                <LogOut className="mr-2 w-4 h-4" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-background font-mono text-sm">
      {/* Desktop Sidebar */}
      <div className="hidden md:block flex-shrink-0">
        <SidebarContent />
      </div>

      <div className="flex-1 flex flex-col min-w-0 bg-[#0c0d12]">
        {/* Mobile Header */}
        <header className="md:hidden h-14 border-b border-border flex items-center justify-between px-4 bg-sidebar z-10">
          <div className="flex items-center gap-3">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="-ml-2 text-muted-foreground h-9 w-9">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 w-64 border-r-border bg-sidebar">
                <SidebarContent />
              </SheetContent>
            </Sheet>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
                <Zap className="w-4 h-4 text-black fill-current" />
              </div>
              <span className="font-black text-base text-white uppercase italic">NovaBet</span>
            </div>
          </div>
          
          {user ? (
            <Link href="/wallet">
              <div className="flex items-center gap-2 bg-sidebar-accent/50 border border-border rounded-lg px-3 py-1.5 hover:bg-sidebar-accent transition-colors">
                <Wallet className="w-4 h-4 text-primary" />
                <span className="text-sm font-bold text-white font-mono">
                  ${balance ? balance.mainBalance.toFixed(2) : "—"}
                </span>
              </div>
            </Link>
          ) : (
            <Link href="/login">
              <Button size="sm" variant="outline" className="border-primary/50 text-primary h-8">Login</Button>
            </Link>
          )}
        </header>

        {/* Desktop Topbar */}
        <header className="hidden md:flex h-14 border-b border-border items-center justify-between px-6 bg-sidebar/80 backdrop-blur-sm z-10 sticky top-0">
          <div className="flex-1" />
          
          <div className="flex items-center gap-3">
            {!user ? (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-white font-mono text-sm">
                    Login
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-[0_0_15px_rgba(20,200,100,0.4)] text-sm h-9">
                    Register
                  </Button>
                </Link>
              </>
            ) : (
              <>
                {/* Balance pill */}
                <Link href="/wallet">
                  <div className="flex items-center gap-2.5 bg-sidebar-accent/50 hover:bg-sidebar-accent border border-border rounded-xl px-4 py-2 cursor-pointer transition-all hover:border-primary/30 group">
                    <div className="w-2 h-2 rounded-full bg-primary shadow-[0_0_8px_rgba(20,200,100,0.8)] animate-pulse" />
                    <span className="text-sm font-bold text-white font-mono">
                      ${balance ? balance.mainBalance.toFixed(2) : "0.00"}
                    </span>
                    <span className="text-xs text-muted-foreground group-hover:text-muted-foreground/80">USD</span>
                  </div>
                </Link>

                {/* Bet slip indicator (desktop) */}
                {legs.length > 0 && (
                  <button
                    onClick={() => setIsOpen(!isOpen)}
                    className={cn(
                      "flex items-center gap-2 border rounded-xl px-3 py-2 transition-all text-sm font-bold",
                      isOpen
                        ? "bg-primary/20 border-primary text-primary"
                        : "bg-sidebar-accent/50 border-border text-white hover:border-primary/50"
                    )}
                  >
                    <Trophy className="w-4 h-4" />
                    <span>{legs.length} {legs.length === 1 ? "sel." : "sels."}</span>
                  </button>
                )}

                <Link href="/wallet">
                  <Button size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-[0_0_15px_rgba(20,200,100,0.3)] text-sm h-9">
                    <Wallet className="w-4 h-4 mr-1.5" />
                    Deposit
                  </Button>
                </Link>
              </>
            )}
          </div>
        </header>

        {/* Main Content Area */}
        <div className="flex-1 flex overflow-hidden relative">
          <main className="flex-1 overflow-y-auto custom-scrollbar">
            <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,_rgba(20,200,100,0.06),_transparent)] z-0" />
            <div className="relative z-10 max-w-7xl mx-auto p-4 md:p-6 lg:p-8">
              {children}
            </div>
          </main>

          {/* Inline desktop bet slip panel (slides in from right within content area) */}
          {isOpen && legs.length > 0 && (
            <div className="hidden lg:flex w-80 border-l border-border bg-sidebar flex-shrink-0 flex-col animate-in slide-in-from-right duration-200">
              <BetSlipPanel onClose={() => setIsOpen(false)} className="h-full" />
            </div>
          )}
        </div>
      </div>

      {/* Chat Sidebar */}
      <div className={cn(
        "hidden xl:block w-72 border-l border-border bg-sidebar flex-shrink-0 z-20",
        isOpen && legs.length > 0 ? "hidden" : "xl:block"
      )}>
        <ChatSidebar />
      </div>

      {/* Mobile floating bet slip button */}
      <FloatingBetSlipButton />

      {/* Mobile bet slip drawer */}
      {isOpen && legs.length > 0 && (
        <div className="lg:hidden fixed inset-x-0 bottom-0 z-50 bg-sidebar border-t border-border rounded-t-2xl shadow-2xl max-h-[80vh] flex flex-col">
          <div className="w-12 h-1 bg-border rounded-full mx-auto mt-3 mb-1 flex-shrink-0" />
          <BetSlipPanel onClose={() => setIsOpen(false)} className="flex-1 overflow-hidden" />
        </div>
      )}
    </div>
  );
}
