import { Link } from "wouter";
import { Zap, Heart } from "lucide-react";

const footerLinks = [
  {
    title: "Platform",
    links: [
      { label: "Casino", href: "/" },
      { label: "Sportsbook", href: "/sportsbook" },
      { label: "Promotions", href: "/promotions" },
      { label: "VIP Club", href: "/vip" },
      { label: "Leaderboard", href: "/leaderboard" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Help Center", href: "/support" },
      { label: "Contact Us", href: "/contact" },
      { label: "KYC Verification", href: "/kyc-verification" },
      { label: "Responsible Gambling", href: "/responsible-gambling" },
      { label: "Provably Fair", href: "/provably-fair" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms of Service", href: "/terms-of-service" },
      { label: "Privacy Policy", href: "/privacy-policy" },
      { label: "Cookie Policy", href: "/cookie-policy" },
      { label: "AML Policy", href: "/aml-policy" },
      { label: "Bonus Terms", href: "/bonus-terms" },
    ],
  },
  {
    title: "Betting",
    links: [
      { label: "Sportsbook Rules", href: "/sportsbook-rules" },
      { label: "Missions & Rewards", href: "/missions" },
      { label: "Bonuses", href: "/bonuses" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-border/60 bg-sidebar/40 mt-8">
      <div className="max-w-7xl mx-auto px-4 py-10 md:px-6">
        {/* Top section */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 mb-10">
          {footerLinks.map((group) => (
            <div key={group.title}>
              <h4 className="text-xs font-bold text-muted-foreground/60 uppercase tracking-[0.15em] mb-3">
                {group.title}
              </h4>
              <ul className="space-y-2">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href}>
                      <span className="text-sm text-muted-foreground hover:text-white transition-colors cursor-pointer">
                        {link.label}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Responsible Gambling Notice */}
        <div className="border border-border/60 rounded-xl bg-background/40 p-4 mb-6">
          <p className="text-xs text-muted-foreground/70 leading-relaxed text-center">
            <span className="text-white font-semibold">18+ only.</span> Gambling can be addictive. Please play responsibly.
            NovaBet promotes responsible gambling.{" "}
            <Link href="/responsible-gambling">
              <span className="text-primary hover:underline cursor-pointer">Learn more about our responsible gambling tools.</span>
            </Link>
          </p>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-border/40">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center shadow-[0_0_10px_rgba(20,200,100,0.3)]">
              <Zap className="w-3.5 h-3.5 text-black fill-current" />
            </div>
            <span className="font-black text-sm text-white uppercase italic">NovaBet</span>
            <span className="text-muted-foreground/40 text-xs">Casino & Sportsbook</span>
          </div>
          <p className="text-xs text-muted-foreground/40 flex items-center gap-1">
            © 2026 NovaBet. All rights reserved. Made with <Heart className="w-3 h-3 text-red-400/60 fill-current" /> for players.
          </p>
        </div>
      </div>
    </footer>
  );
}
