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
  Menu,
  ShieldCheck,
  Target,
  ChevronDown,
  Zap,
  Bell,
  Plus,
  Dices,
  BarChart3,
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
import { AnnouncementBar } from "./announcement-bar";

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
      { icon: Dices, label: "Sportsbook", href: "/sportsbook" },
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
      <div className="px-5 py-4 flex items-center gap-3 border-b border-sidebar-border">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-[0_0_16px_rgba(20,200,100,0.5)] flex-shrink-0">
          <Zap className="w-4 h-4 text-black fill-current" />
        </div>
        <span className="text-lg font-black tracking-tight text-white uppercase italic">NovaBet</span>
      </div>

      {/* Balance pill (only shown when logged in) */}
      {user && balance && (
        <div className="mx-3 mt-3">
          <Link href="/wallet">
            <div className="flex items-center justify-between bg-background/60 hover:bg-background/80 border border-border/60 hover:border-primary/30 rounded-xl px-3.5 py-2.5 cursor-pointer transition-all group">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-primary shadow-[0_0_6px_rgba(20,200,100,0.8)] animate-pulse" />
                <span className="text-sm font-bold text-white tabular-nums">${balance.mainBalance.toFixed(2)}</span>
                <span className="text-xs text-muted-foreground">USD</span>
              </div>
              <div className="flex items-center gap-1 text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                <Plus className="w-3 h-3" />
                <span className="text-xs font-semibold">Deposit</span>
              </div>
            </div>
          </Link>
        </div>
      )}

      <nav className="flex-1 px-3 py-3 space-y-4 overflow-y-auto">
        {navItems.map((group) => (
          <div key={group.section}>
            <h4 className="px-3 mb-1.5 text-[10px] font-bold text-muted-foreground/60 uppercase tracking-[0.15em]">
              {group.section}
            </h4>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
                const isSportsbook = item.href === "/sportsbook";
                return (
                  <Link key={item.href} href={item.href} className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 group relative",
                    isActive
                      ? "bg-primary/15 text-primary font-semibold"
                      : "text-muted-foreground hover:bg-white/5 hover:text-white"
                  )}>
                    {isActive && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 bg-primary rounded-full" />
                    )}
                    <item.icon className={cn(
                      "w-[17px] h-[17px] transition-colors flex-shrink-0",
                      isActive ? "text-primary" : "group-hover:text-white"
                    )} />
                    <span className="text-sm flex-1">{item.label}</span>
                    {isSportsbook && legs.length > 0 && (
                      <span className="bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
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

      {/* Bottom: user card or login CTA */}
      {user ? (
        <div className="p-3 border-t border-sidebar-border">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <div className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/5 cursor-pointer transition-colors group">
                <Avatar className="w-8 h-8 border-2 border-primary/20 flex-shrink-0">
                  <AvatarImage src={user.avatarUrl || ""} />
                  <AvatarFallback className="bg-primary/15 text-primary text-xs font-bold">
                    {user.username.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 overflow-hidden min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{user.username}</p>
                  <p className="text-xs text-muted-foreground capitalize">{user.role.replace("_", " ")}</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0 group-hover:text-white transition-colors" />
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" className="w-52 bg-popover border-border mb-1">
              <DropdownMenuLabel className="text-xs text-muted-foreground font-normal">Signed in as <span className="text-white font-semibold">{user.username}</span></DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-border" />
              <Link href="/profile">
                <DropdownMenuItem className="cursor-pointer gap-2 focus:bg-white/5">
                  <User className="w-4 h-4" /> Profile
                </DropdownMenuItem>
              </Link>
              <Link href="/wallet">
                <DropdownMenuItem className="cursor-pointer gap-2 focus:bg-white/5">
                  <Wallet className="w-4 h-4" /> Wallet
                </DropdownMenuItem>
              </Link>
              {['admin', 'super_admin'].includes(user.role) && (
                <>
                  <DropdownMenuSeparator className="bg-border" />
                  <Link href="/admin">
                    <DropdownMenuItem className="cursor-pointer gap-2 focus:bg-primary/10">
                      <ShieldCheck className="w-4 h-4 text-primary" />
                      <span className="text-primary font-medium">Admin Dashboard</span>
                    </DropdownMenuItem>
                  </Link>
                </>
              )}
              <DropdownMenuSeparator className="bg-border" />
              <DropdownMenuItem
                className="text-destructive cursor-pointer gap-2 focus:bg-destructive/10 focus:text-destructive"
                onClick={() => logout()}
              >
                <LogOut className="w-4 h-4" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : (
        <div className="p-3 border-t border-sidebar-border space-y-2">
          <Link href="/register">
            <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-[0_0_12px_rgba(20,200,100,0.3)] h-9 text-sm">
              Create Account
            </Button>
          </Link>
          <Link href="/login">
            <Button variant="ghost" className="w-full text-muted-foreground hover:text-white h-9 text-sm">
              Sign in
            </Button>
          </Link>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-background text-sm">
      {/* Desktop Sidebar */}
      <div className="hidden md:block flex-shrink-0">
        <SidebarContent />
      </div>

      <div className="flex-1 flex flex-col min-w-0 bg-[#0c0d12]">
        {/* Announcement Bar */}
        <AnnouncementBar />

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
                <span className="text-sm font-bold text-white tabular-nums">
                  ${balance ? balance.mainBalance.toFixed(2) : "—"}
                </span>
              </div>
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button size="sm" variant="ghost" className="text-muted-foreground h-8 text-xs">Login</Button>
              </Link>
              <Link href="/register">
                <Button size="sm" className="bg-primary text-primary-foreground h-8 text-xs font-bold">Register</Button>
              </Link>
            </div>
          )}
        </header>

        {/* Desktop Topbar */}
        <header className="hidden md:flex h-13 border-b border-border items-center justify-between px-6 bg-sidebar/60 backdrop-blur-sm z-10 flex-shrink-0">
          {/* Left: breadcrumb-style page context */}
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Zap className="w-3.5 h-3.5 text-primary" />
            <span className="text-white font-semibold">NovaBet</span>
            <span className="text-muted-foreground/40">·</span>
            <span>Provably Fair Casino</span>
          </div>
          
          <div className="flex items-center gap-2">
            {!user ? (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-white text-sm h-9">
                    Sign in
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-[0_0_15px_rgba(20,200,100,0.35)] text-sm h-9 px-5">
                    Register
                  </Button>
                </Link>
              </>
            ) : (
              <div className="flex items-center gap-2">
                {/* Bet slip indicator */}
                {legs.length > 0 && (
                  <button
                    onClick={() => setIsOpen(!isOpen)}
                    className={cn(
                      "flex items-center gap-2 border rounded-lg px-3 py-1.5 transition-all text-sm font-semibold",
                      isOpen
                        ? "bg-primary/15 border-primary/50 text-primary"
                        : "bg-sidebar-accent/50 border-border text-white hover:border-primary/40"
                    )}
                  >
                    <BarChart3 className="w-4 h-4" />
                    <span>{legs.length} {legs.length === 1 ? "sel." : "sels."}</span>
                  </button>
                )}

                {/* Notifications bell placeholder */}
                <button className="w-9 h-9 rounded-lg flex items-center justify-center text-muted-foreground hover:text-white hover:bg-white/5 transition-colors relative">
                  <Bell className="w-4 h-4" />
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-primary" />
                </button>

                {/* Balance */}
                <Link href="/wallet">
                  <div className="flex items-center gap-2 bg-background/60 hover:bg-background/80 border border-border hover:border-primary/30 rounded-lg px-3.5 py-1.5 cursor-pointer transition-all">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_6px_rgba(20,200,100,0.8)] animate-pulse" />
                    <span className="text-sm font-bold text-white tabular-nums">
                      ${balance ? balance.mainBalance.toFixed(2) : "0.00"}
                    </span>
                    <span className="text-xs text-muted-foreground">USD</span>
                  </div>
                </Link>

                {/* Deposit CTA */}
                <Link href="/wallet">
                  <Button size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-[0_0_12px_rgba(20,200,100,0.3)] text-sm h-9 px-4 gap-1.5">
                    <Plus className="w-3.5 h-3.5" />
                    Deposit
                  </Button>
                </Link>

                {/* User avatar dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="w-9 h-9 rounded-lg overflow-hidden border-2 border-border hover:border-primary/30 transition-colors focus:outline-none">
                      <Avatar className="w-full h-full">
                        <AvatarImage src={user.avatarUrl || ""} />
                        <AvatarFallback className="bg-primary/15 text-primary text-xs font-bold w-9 h-9">
                          {user.username.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52 bg-popover border-border mt-1">
                    <DropdownMenuLabel className="text-xs text-muted-foreground font-normal">
                      Signed in as <span className="text-white font-semibold">{user.username}</span>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator className="bg-border" />
                    <Link href="/profile">
                      <DropdownMenuItem className="cursor-pointer gap-2 focus:bg-white/5">
                        <User className="w-4 h-4" /> Profile
                      </DropdownMenuItem>
                    </Link>
                    <Link href="/wallet">
                      <DropdownMenuItem className="cursor-pointer gap-2 focus:bg-white/5">
                        <Wallet className="w-4 h-4" /> Wallet
                      </DropdownMenuItem>
                    </Link>
                    {['admin', 'super_admin'].includes(user.role) && (
                      <>
                        <DropdownMenuSeparator className="bg-border" />
                        <Link href="/admin">
                          <DropdownMenuItem className="cursor-pointer gap-2 focus:bg-primary/10">
                            <ShieldCheck className="w-4 h-4 text-primary" />
                            <span className="text-primary font-medium">Admin Dashboard</span>
                          </DropdownMenuItem>
                        </Link>
                      </>
                    )}
                    <DropdownMenuSeparator className="bg-border" />
                    <DropdownMenuItem
                      className="text-destructive cursor-pointer gap-2 focus:bg-destructive/10 focus:text-destructive"
                      onClick={() => logout()}
                    >
                      <LogOut className="w-4 h-4" />
                      Log out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}
          </div>
        </header>

        {/* Main Content Area */}
        <div className="flex-1 flex overflow-hidden relative">
          <main className="flex-1 overflow-y-auto custom-scrollbar">
            <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_80%_40%_at_50%_-10%,_rgba(20,200,100,0.05),_transparent)] z-0" />
            <div className="relative z-10 max-w-7xl mx-auto p-4 md:p-6">
              {children}
            </div>
          </main>

          {/* Inline desktop bet slip panel */}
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
