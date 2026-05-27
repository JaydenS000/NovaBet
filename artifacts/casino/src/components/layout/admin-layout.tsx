import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Users, 
  ListOrdered, 
  Gamepad2, 
  LogOut,
  ArrowLeft,
  Gift,
  Trophy,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/lib/auth";

interface AdminLayoutProps {
  children: ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  const navItems = [
    { icon: LayoutDashboard, label: "Dashboard", href: "/admin" },
    { icon: Users, label: "Players", href: "/admin/users" },
    { icon: ListOrdered, label: "Transactions", href: "/admin/transactions" },
    { icon: Gamepad2, label: "Games", href: "/admin/games" },
    { icon: Trophy, label: "Sportsbook", href: "/admin/sportsbook" },
    { icon: Gift, label: "Bonuses", href: "/admin/bonuses" },
    { icon: UserCheck, label: "KYC Review", href: "/admin/kyc" },
    { icon: ShieldCheck, label: "Audit Log", href: "/admin/audit-log" },
  ];

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-background">
      {/* Admin Sidebar */}
      <div className="flex flex-col h-full bg-sidebar border-r border-sidebar-border w-56 flex-shrink-0">
        <div className="p-5">
          <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
            <span className="text-primary">Admin</span>
            <span className="text-muted-foreground">NovaBet</span>
          </h1>
          {user && (
            <p className="text-xs text-muted-foreground mt-1">{user.email}</p>
          )}
        </div>

        <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href} className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors text-sm ${
                isActive 
                  ? "bg-primary/10 text-primary font-medium border border-primary/20" 
                  : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              }`}>
                <item.icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-sidebar-border space-y-1">
          <Link href="/">
            <button className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm text-muted-foreground hover:text-white transition-colors rounded-md hover:bg-sidebar-accent/30">
              <ArrowLeft className="w-4 h-4" />
              Back to App
            </button>
          </Link>
          <button 
            onClick={() => logout()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm text-destructive hover:text-destructive/80 transition-colors rounded-md hover:bg-destructive/10"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <div className="flex-1 p-6 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
