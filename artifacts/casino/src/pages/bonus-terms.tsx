import { MainLayout } from "@/components/layout/main-layout";
import { Gift, ChevronRight, AlertCircle } from "lucide-react";

const sections = [
  {
    id: "general",
    title: "1. General Bonus Terms",
    content: `These Bonus Terms apply to all bonuses, promotions, free bets, and offers made available on the NovaBet platform. By claiming any bonus, you agree to be bound by these terms, as well as the individual terms and conditions applicable to each promotion.

NovaBet reserves the right to modify, suspend, or terminate any bonus or promotion at any time without prior notice. Bonuses are intended for personal entertainment only and may not be transferred or used for commercial purposes.

Bonuses are available to registered users in eligible jurisdictions only. Residents of certain jurisdictions may be excluded from promotions due to regulatory requirements.`,
  },
  {
    id: "wagering",
    title: "2. Wagering Requirements",
    content: `All bonuses are subject to wagering requirements before any bonus funds or associated winnings can be withdrawn. The specific wagering multiplier applicable to each bonus is stated in that bonus's individual terms.

How wagering is calculated:
• Wagering is calculated based on the total bonus amount received.
• Only wagers placed using bonus funds count toward the wagering requirement.
• Real-money wagers do not count toward bonus wagering.

Contribution rates by game type:
• Casino slots: 100% of wager counts
• Crash, Dice, Mines, and other originals: 100% of wager counts
• Sportsbook bets (pre-match): 100% of wager counts
• Sportsbook live bets: 50% of wager counts
• Table games (if available): 10% of wager counts

Wagering requirements must be met within the stated validity period. Any bonus balance remaining after the expiry date will be removed.`,
  },
  {
    id: "eligibility",
    title: "3. Eligibility & Restrictions",
    content: `Bonuses are subject to the following eligibility restrictions:

• You must be a registered account holder who has completed email verification.
• Only one bonus of the same type may be active at a time unless otherwise stated.
• Deposits and wagers made via certain payment methods may not qualify for bonus offers (stated at the time of deposit).
• Bonuses cannot be claimed with funds that are the subject of a chargeback or payment dispute.
• Players using VPNs or proxies to circumvent geographic restrictions are not eligible for bonuses.
• Employees, affiliates, and their immediate family members are not eligible for bonuses.`,
  },
  {
    id: "withdrawal",
    title: "4. Withdrawal of Bonus Funds",
    content: `Bonus funds are credited to your bonus wallet and become withdrawable only after all wagering requirements have been satisfied.

Maximum withdrawal limits:
• The maximum amount that may be withdrawn from bonus winnings is capped at the amount stated in the individual bonus terms. Where not stated, the default cap is 5x the bonus amount.

Withdrawal procedure:
• Once wagering requirements are complete, bonus funds automatically transfer to your main wallet.
• Standard KYC verification applies to all withdrawals.
• We reserve the right to apply enhanced due diligence before processing large withdrawals from bonus play.`,
  },
  {
    id: "abuse",
    title: "5. Bonus Abuse & Fraud Prevention",
    content: `NovaBet employs systems to detect and prevent bonus abuse. The following activities are strictly prohibited:

• Creating multiple accounts to claim bonuses more than once.
• Using low-variance strategies such as placing opposing bets to satisfy wagering requirements with minimal risk.
• Collusion with other users to exploit bonus offers.
• Arbitrage betting designed to exploit bonus terms.
• Using automated software to meet wagering requirements.

If we determine that any of the above has occurred, we reserve the right to void any bonus, forfeit associated winnings, and close the account.`,
  },
  {
    id: "expiry",
    title: "6. Bonus Expiry",
    content: `All bonuses have a stated validity period. Any bonus balance, associated winnings, or free bets that have not been used or claimed within the validity period will be automatically removed from your account.

• Welcome bonus: Valid for 30 days from the date of claim.
• Daily reload bonus: Valid for 24 hours from the date credited.
• Free bets: Valid for 7 days from the date of issue.
• Cashback: Valid for 7 days from the date credited.

Expired bonuses cannot be reinstated under any circumstances.`,
  },
  {
    id: "changes",
    title: "7. Changes & Termination",
    content: `NovaBet reserves the right to:

• Modify the terms and conditions of any ongoing promotion at any time.
• Withdraw any offer or bonus from any player at our absolute discretion.
• Terminate the entire bonus program with reasonable notice.

In the event of a system error, misprint, or technical fault resulting in incorrect bonus amounts being credited, we reserve the right to correct or void such bonuses.`,
  },
];

export default function BonusTerms() {
  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="border border-border/60 rounded-2xl bg-card p-6 md:p-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Gift className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">Bonus Terms & Conditions</h1>
              <p className="text-muted-foreground text-sm mt-0.5">Last updated: May 2026</p>
            </div>
          </div>
          <p className="text-muted-foreground leading-relaxed">
            These terms apply to all bonuses and promotional offers on the NovaBet platform. Please read them carefully before claiming any bonus.
          </p>
        </div>

        {/* Important Notice */}
        <div className="border border-amber-500/20 rounded-xl bg-amber-500/5 p-5 flex gap-3">
          <AlertCircle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-muted-foreground leading-relaxed">
            <span className="text-white font-semibold">Important: </span>
            All bonuses are subject to wagering requirements before withdrawal. The specific multiplier for each bonus is listed in the individual promotion terms. Bonus abuse will result in account suspension and forfeiture of funds.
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
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors py-1"
              >
                <ChevronRight className="w-3.5 h-3.5 text-primary/60 flex-shrink-0" />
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
          These Bonus Terms were last updated in May 2026. © 2026 NovaBet.
        </p>
      </div>
    </MainLayout>
  );
}
