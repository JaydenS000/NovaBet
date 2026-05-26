import { MainLayout } from "@/components/layout/main-layout";
import { Trophy, ChevronRight, AlertCircle } from "lucide-react";

const sections = [
  {
    id: "general",
    title: "1. General Sportsbook Rules",
    content: `These Sportsbook Rules govern all sports betting activity on the NovaBet platform. By placing a bet, you confirm that you have read, understood, and agreed to these rules.

NovaBet reserves the right to:
• Refuse, limit, or cancel any bet at its sole discretion.
• Correct obvious errors in odds or bet settlements.
• Suspend or close betting markets at any time.

All bets are accepted subject to these rules. In the event of any conflict between these rules and the specific rules for an individual sport or market, the specific rules take precedence.`,
  },
  {
    id: "bet-placement",
    title: "2. Bet Placement",
    content: `Bets are only valid once they have been accepted and confirmed by our system. A bet slip confirmation with a unique bet ID serves as proof of acceptance.

• Bets may only be placed by registered, verified account holders.
• The minimum and maximum stake amounts are displayed on each betting market.
• We reserve the right to limit bet amounts for any market, event, or player.
• Once a bet is confirmed, it cannot be changed or cancelled (except where cash-out is available).
• NovaBet is not responsible for bets not accepted due to connectivity issues on your side.`,
  },
  {
    id: "odds",
    title: "3. Odds & Markets",
    content: `All odds are displayed in decimal format by default. Odds are subject to change until a bet is confirmed.

• Odds at the time of bet placement are locked once the bet is accepted.
• NovaBet reserves the right to suspend markets at any time (e.g., during live events pending a key incident).
• If odds are published in error (e.g., manifestly incorrect pricing), we reserve the right to void bets placed at those odds.
• Live (in-play) betting odds are subject to rapid changes based on the current state of play.`,
  },
  {
    id: "settlement",
    title: "4. Bet Settlement",
    content: `Bets are settled based on the official result of the relevant event as determined by the governing body. Settlement is typically completed within 24 hours of the conclusion of the event.

Settlement rules by bet type:
• Win/Draw/Win (1X2): Settled on the result at full-time (90 minutes + injury time for football).
• Asian Handicap: Settled on the result at full-time, applying the stated handicap.
• Over/Under totals: Settled on the total goals/points/runs at full-time.
• Both Teams to Score: Settled on whether both teams have scored at least one goal by full-time.
• Correct Score: Settled on the final full-time score.
• First/Last Goal Scorer: Settled on official goal scorer records.

Winnings are credited to your account balance immediately upon settlement.`,
  },
  {
    id: "void-bets",
    title: "5. Void Bets & Refunds",
    content: `Bets may be voided in the following circumstances:

• The event is postponed and not rescheduled within 48 hours.
• The event is abandoned before completion and no official result is declared.
• The market is settled in error and corrected.
• Force majeure events that prevent a result from being determined.
• Obvious errors in odds or market descriptions.

Voided bets are refunded in full to your account balance. In accumulators (parlays), voided selections are treated as non-runners, and the bet is recalculated without the void leg.`,
  },
  {
    id: "accumulators",
    title: "6. Accumulator (Parlay) Rules",
    content: `An accumulator (or parlay) combines multiple selections into one bet. All selections must win for the accumulator to win.

Key rules:
• The maximum number of selections per accumulator is 20.
• Conflicting selections (e.g., opposing outcomes of the same event) may be rejected.
• If one or more selections are void, the accumulator is recalculated using the remaining valid selections.
• Maximum payout limits apply to accumulator bets. The maximum payout is displayed on the bet slip.`,
  },
  {
    id: "live-betting",
    title: "7. In-Play (Live) Betting",
    content: `In-play betting allows you to place bets during a live sporting event. The following rules apply:

• Bets may be refused or delayed during key incidents (e.g., goals, red cards, penalties).
• NovaBet employs a brief "delay" mechanism to protect against exploitation of data feed advantages.
• Live scores and statistics displayed are for reference only and may not reflect the exact state of play at the moment of bet placement.
• We accept no responsibility for incorrect live data displayed on the platform.`,
  },
  {
    id: "responsible",
    title: "8. Responsible Betting",
    content: `We encourage all players to bet responsibly. The following tools are available:

• Deposit limits to control your total funding.
• Bet limits to restrict the maximum stake per bet.
• Self-exclusion to take a break from betting.

Sportsbook betting involves risk. Past results do not guarantee future outcomes. If you feel you are losing control of your betting, please contact our support team or visit our Responsible Gambling page immediately.`,
  },
];

export default function SportsbookRules() {
  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="border border-border/60 rounded-2xl bg-card p-6 md:p-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">Sportsbook Rules</h1>
              <p className="text-muted-foreground text-sm mt-0.5">Last updated: May 2026</p>
            </div>
          </div>
          <p className="text-muted-foreground leading-relaxed">
            These rules govern all sports betting on NovaBet. Please read them carefully before placing any bets.
          </p>
        </div>

        {/* Notice */}
        <div className="border border-blue-500/20 rounded-xl bg-blue-500/5 p-5 flex gap-3">
          <AlertCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-muted-foreground leading-relaxed">
            <span className="text-white font-semibold">Note: </span>
            In the event of any discrepancy between these general rules and the specific rules for a particular sport or market, the specific rules will apply. NovaBet's decision on all settlement matters is final.
          </p>
        </div>

        {/* Table of Contents */}
        <div className="border border-border/60 rounded-xl bg-card p-5">
          <h2 className="text-sm font-bold text-white uppercase tracking-widest mb-3">Contents</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-blue-400 transition-colors py-1"
              >
                <ChevronRight className="w-3.5 h-3.5 text-blue-400/60 flex-shrink-0" />
                {section.title}
              </a>
            ))}
          </div>
        </div>

        {/* Sections */}
        <div className="space-y-6">
          {sections.map((section) => (
            <div key={section.id} id={section.id} className="border border-border/60 rounded-xl bg-card p-6">
              <h2 className="text-lg font-bold text-white mb-3">{section.title}</h2>
              <div className="text-muted-foreground text-sm leading-relaxed whitespace-pre-line">
                {section.content}
              </div>
            </div>
          ))}
        </div>

        <p className="text-center text-xs text-muted-foreground/50 pb-4">
          © 2026 NovaBet. Sportsbook Rules last updated May 2026.
        </p>
      </div>
    </MainLayout>
  );
}
