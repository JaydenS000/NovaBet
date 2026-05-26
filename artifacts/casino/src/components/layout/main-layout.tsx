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
  Target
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

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const { user, logout } = useAuth();
  const [location] = useLocation();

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
      <div className="p-6 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-[0_0_15px_rgba(20,200,100,0.5)]">
          <Gamepad2 className="w-5 h-5 text-primary-foreground" />
        </div>
        <span className="text-xl font-bold tracking-tight text-white uppercase italic">NovaBet</span>
      </div>

      <nav className="flex-1 px-4 space-y-6 overflow-y-auto">
        {navItems.map((group) => (
          <div key={group.section}>
            <h4 className="px-3 mb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {group.section}
            </h4>
            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
                return (
                  <Link key={item.href} href={item.href} className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors ${
                    isActive ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-white"
                  }`}>
                    <item.icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {user && (
        <div className="p-4 border-t border-sidebar-border mt-auto">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <div className="flex items-center gap-3 p-2 rounded-md hover:bg-sidebar-accent/50 cursor-pointer transition-colors">
                <Avatar className="w-10 h-10 border-2 border-primary/20">
                  <AvatarImage src={user.avatarUrl || ""} />
                  <AvatarFallback className="bg-primary/10 text-primary">
                    {user.username.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 overflow-hidden">
                  <p className="text-sm font-medium text-white truncate">{user.username}</p>
                  <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
                </div>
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
      <div className="hidden md:block">
        <SidebarContent />
      </div>

      <div className="flex-1 flex flex-col min-w-0 bg-[#0c0d12]">
        {/* Mobile Header */}
        <header className="md:hidden h-16 border-b border-border flex items-center justify-between px-4 bg-background">
          <div className="flex items-center gap-3">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="-ml-2 text-muted-foreground">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 w-64 border-r-border bg-sidebar">
                <SidebarContent />
              </SheetContent>
            </Sheet>
            <span className="font-bold text-lg text-white uppercase italic">NovaBet</span>
          </div>
          
          {user ? (
            <Link href="/wallet">
              <Button size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-[0_0_10px_rgba(20,200,100,0.3)]">
                Wallet
              </Button>
            </Link>
          ) : (
            <Link href="/login">
              <Button size="sm" variant="outline" className="border-primary/50 text-primary">Login</Button>
            </Link>
          )}
        </header>

        {/* Desktop Topbar */}
        <header className="hidden md:flex h-16 border-b border-border items-center justify-between px-6 bg-background/95 backdrop-blur z-10 sticky top-0">
          <div className="flex-1" />
          
          <div className="flex items-center gap-4">
            {!user ? (
              <>
                <Link href="/login">
                  <Button variant="ghost" className="text-muted-foreground hover:text-white font-mono">Login</Button>
                </Link>
                <Link href="/register">
                  <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-[0_0_15px_rgba(20,200,100,0.4)] transition-shadow">
                    Register
                  </Button>
                </Link>
              </>
            ) : (
              <Link href="/wallet">
                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-[0_0_15px_rgba(20,200,100,0.4)] transition-shadow hover:shadow-[0_0_25px_rgba(20,200,100,0.6)]">
                  Wallet
                </Button>
              </Link>
            )}
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto custom-scrollbar relative">
          <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/5 via-background to-background" />
          <div className="relative z-10 max-w-7xl mx-auto p-4 md:p-8">
            {children}
          </div>
        </main>
      </div>

      {/* Chat Sidebar */}
      <div className="hidden lg:block w-80 border-l border-border bg-sidebar flex-shrink-0 z-20">
        <ChatSidebar />
      </div>
    </div>
  );
}
