import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/lib/auth";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { BetSlipProvider } from "@/lib/bet-slip";

import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Login from "@/pages/login";
import Register from "@/pages/register";
import GameDetail from "@/pages/game-detail";
import Wallet from "@/pages/wallet";
import Bonuses from "@/pages/bonuses";
import VIP from "@/pages/vip";
import Leaderboard from "@/pages/leaderboard";
import Profile from "@/pages/profile";
import ProvablyFair from "@/pages/provably-fair";

import Sportsbook from "@/pages/sportsbook";
import EventDetail from "@/pages/event-detail";
import Missions from "@/pages/missions";

import Promotions from "@/pages/promotions";
import TermsOfService from "@/pages/terms-of-service";
import PrivacyPolicy from "@/pages/privacy-policy";
import ResponsibleGambling from "@/pages/responsible-gambling";
import AMLPolicy from "@/pages/aml-policy";
import KYCVerification from "@/pages/kyc-verification";
import CookiePolicy from "@/pages/cookie-policy";
import Support from "@/pages/support";
import Contact from "@/pages/contact";
import BonusTerms from "@/pages/bonus-terms";
import SportsbookRules from "@/pages/sportsbook-rules";

import AdminDashboard from "@/pages/admin/dashboard";
import AdminUsers from "@/pages/admin/users";
import AdminTransactions from "@/pages/admin/transactions";
import AdminGames from "@/pages/admin/games";
import AdminBonuses from "@/pages/admin/bonuses";
import AdminSportsbook from "@/pages/admin/sportsbook";
import AdminKYC from "@/pages/admin/kyc";
import AdminAuditLog from "@/pages/admin/audit-log";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      
      <Route path="/games/:id" component={GameDetail} />
      
      <Route path="/sportsbook" component={Sportsbook} />
      <Route path="/sportsbook/:id" component={EventDetail} />
      <Route path="/missions" component={Missions} />

      {/* Informational Pages */}
      <Route path="/promotions" component={Promotions} />
      <Route path="/terms-of-service" component={TermsOfService} />
      <Route path="/privacy-policy" component={PrivacyPolicy} />
      <Route path="/responsible-gambling" component={ResponsibleGambling} />
      <Route path="/aml-policy" component={AMLPolicy} />
      <Route path="/kyc-verification" component={KYCVerification} />
      <Route path="/cookie-policy" component={CookiePolicy} />
      <Route path="/support" component={Support} />
      <Route path="/contact" component={Contact} />
      <Route path="/bonus-terms" component={BonusTerms} />
      <Route path="/sportsbook-rules" component={SportsbookRules} />
      
      <Route path="/wallet">
        <ProtectedRoute>
          <Wallet />
        </ProtectedRoute>
      </Route>
      
      <Route path="/bonuses">
        <ProtectedRoute>
          <Bonuses />
        </ProtectedRoute>
      </Route>
      
      <Route path="/vip">
        <ProtectedRoute>
          <VIP />
        </ProtectedRoute>
      </Route>
      
      <Route path="/leaderboard">
        <Leaderboard />
      </Route>
      
      <Route path="/profile">
        <ProtectedRoute>
          <Profile />
        </ProtectedRoute>
      </Route>

      <Route path="/provably-fair" component={ProvablyFair} />
      
      {/* Admin Routes */}
      <Route path="/admin">
        <ProtectedRoute>
          <AdminDashboard />
        </ProtectedRoute>
      </Route>
      <Route path="/admin/users">
        <ProtectedRoute>
          <AdminUsers />
        </ProtectedRoute>
      </Route>
      <Route path="/admin/transactions">
        <ProtectedRoute>
          <AdminTransactions />
        </ProtectedRoute>
      </Route>
      <Route path="/admin/games">
        <ProtectedRoute>
          <AdminGames />
        </ProtectedRoute>
      </Route>
      <Route path="/admin/sportsbook">
        <ProtectedRoute>
          <AdminSportsbook />
        </ProtectedRoute>
      </Route>
      <Route path="/admin/bonuses">
        <ProtectedRoute>
          <AdminBonuses />
        </ProtectedRoute>
      </Route>
      <Route path="/admin/kyc">
        <ProtectedRoute>
          <AdminKYC />
        </ProtectedRoute>
      </Route>
      <Route path="/admin/audit-log">
        <ProtectedRoute>
          <AdminAuditLog />
        </ProtectedRoute>
      </Route>
      
      {/* Fallback */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <BetSlipProvider>
              <Router />
            </BetSlipProvider>
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
