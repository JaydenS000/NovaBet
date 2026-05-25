import { ReactNode } from "react";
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
  ShieldCheck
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
    { icon: Gamepad2, label: "Lobby", href: "/" },
    { icon: Wallet, label: "Wallet", href: "/wallet" },
    { icon: Gift, label: "Bonuses", href: "/bonuses" },
    { icon: Crown, label: "VIP", href: "/vip" },
    { icon: Trophy, label: "Leaderboard", href: "/leaderboard" },
    { icon: ShieldCheck, label: "Provably Fair", href: "/provably-fair" },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-sidebar border-r border-sidebar-border w-64 text-sidebar-foreground">
      <div className="p-6 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
          <Gamepad2 className="w-5 h-5 text-primary-foreground" />
        </div>
        <span className="text-xl font-bold tracking-tight text-white">NovaBet</span>
      </div>

      <nav className="flex-1 px-4 space-y-2 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href} className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors ${
              isActive ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
            }`}>
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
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
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <Link href="/profile">
                <DropdownMenuItem className="cursor-pointer">
                  <User className="mr-2 w-4 h-4" />
                  Profile
                </DropdownMenuItem>
              </Link>
              {['admin', 'super_admin'].includes(user.role) && (
                <Link href="/admin">
                  <DropdownMenuItem className="cursor-pointer">
                    <ShieldCheck className="mr-2 w-4 h-4 text-primary" />
                    <span className="text-primary font-medium">Admin Dashboard</span>
                  </DropdownMenuItem>
                </Link>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive cursor-pointer" onClick={() => logout()}>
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
    <div className="flex h-[100dvh] w-full overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden md:block">
        <SidebarContent />
      </div>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="md:hidden h-16 border-b border-border flex items-center justify-between px-4 bg-background">
          <div className="flex items-center gap-3">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="-ml-2">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 w-64">
                <SidebarContent />
              </SheetContent>
            </Sheet>
            <span className="font-bold text-lg text-white">NovaBet</span>
          </div>
          
          {user ? (
            <Link href="/wallet">
              <Button size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
                Wallet
              </Button>
            </Link>
          ) : (
            <Link href="/login">
              <Button size="sm" variant="default">Login</Button>
            </Link>
          )}
        </header>

        {/* Desktop Topbar */}
        <header className="hidden md:flex h-16 border-b border-border items-center justify-between px-6 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 z-10 sticky top-0">
          <div className="flex-1" />
          
          <div className="flex items-center gap-4">
            {!user ? (
              <>
                <Link href="/login">
                  <Button variant="ghost" className="text-muted-foreground hover:text-white">Login</Button>
                </Link>
                <Link href="/register">
                  <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
                    Register
                  </Button>
                </Link>
              </>
            ) : (
              <Link href="/wallet">
                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold hover-elevate">
                  Wallet
                </Button>
              </Link>
            )}
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>

      {/* Chat Sidebar */}
      <div className="hidden lg:block w-80 border-l border-border bg-card flex-shrink-0">
        <ChatSidebar />
      </div>
    </div>
  );
}
