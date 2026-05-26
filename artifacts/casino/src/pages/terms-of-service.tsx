import { MainLayout } from "@/components/layout/main-layout";
import { FileText, ChevronRight } from "lucide-react";

const sections = [
  {
    id: "acceptance",
    title: "1. Acceptance of Terms",
    content: `By accessing or using NovaBet (the "Platform"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, you must not use the Platform. These Terms constitute a legally binding agreement between you and NovaBet.

We reserve the right to modify these Terms at any time. Continued use of the Platform following notification of changes constitutes your acceptance of those changes. It is your responsibility to review these Terms periodically.`,
  },
  {
    id: "eligibility",
    title: "2. Eligibility",
    content: `To use the Platform, you must:

• Be at least 18 years of age, or the legal minimum age for gambling in your jurisdiction, whichever is higher.
• Not be a resident of or physically located in a jurisdiction where online gambling is prohibited.
• Have full legal capacity to enter into a binding agreement.
• Not be a professional in a sport or event on which we offer betting markets where your participation would be prohibited.

By registering an account, you represent and warrant that you meet all eligibility requirements. We reserve the right to verify your age and identity at any time and to suspend your account pending verification.`,
  },
  {
    id: "account",
    title: "3. Account Registration & Security",
    content: `When creating an account, you agree to provide accurate, current, and complete information. You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account.

You must:
• Register only one account per person, household, or IP address.
• Not share your account with any other person.
• Notify us immediately of any unauthorized access to or use of your account.
• Keep your contact details up to date.

We reserve the right to close duplicate accounts and to apply adjustments or restrictions where multiple accounts are identified.`,
  },
  {
    id: "deposits-withdrawals",
    title: "4. Deposits & Withdrawals",
    content: `All deposits and withdrawals are processed in accordance with our payment policies. Minimum deposit and withdrawal amounts apply and are displayed in the Wallet section.

Withdrawals are subject to identity verification (KYC) requirements. We reserve the right to request documentation to verify your identity before processing any withdrawal. Processing times vary depending on the payment method selected.

We are not responsible for delays caused by payment processors or banking institutions. All transactions are subject to fraud screening and may be delayed or declined if suspicious activity is detected.`,
  },
  {
    id: "fair-play",
    title: "5. Fair Play & Prohibited Conduct",
    content: `You agree not to engage in any of the following prohibited conduct:

• Fraudulent or dishonest activity, including the use of stolen payment methods.
• Collusion with other players or manipulation of games.
• Use of automated software, bots, or scripts to interact with the Platform.
• Exploiting bugs, glitches, or vulnerabilities in the software.
• Creating multiple accounts to abuse bonus offers.
• Providing false information during registration or verification.
• Using the Platform for money laundering or other illegal financial activities.

Violation of these rules may result in immediate account suspension, forfeiture of funds, and referral to relevant authorities.`,
  },
  {
    id: "bonuses",
    title: "6. Bonuses & Promotions",
    content: `All bonuses and promotions are subject to the specific terms and conditions stated at the time of the offer, as well as our general Bonus Terms & Conditions. We reserve the right to modify, suspend, or cancel any promotion at any time.

Bonuses are offered at our sole discretion. We reserve the right to reclaim any bonus and any winnings derived from such a bonus if we have reasonable grounds to believe that a bonus has been claimed fraudulently or in violation of these Terms or the applicable bonus terms.`,
  },
  {
    id: "responsible-gambling",
    title: "7. Responsible Gambling",
    content: `We are committed to responsible gambling. We offer a range of tools to help you manage your gambling activity, including deposit limits, session time limits, self-exclusion, and reality checks.

If you feel that your gambling is becoming a problem, please use our self-exclusion tools or contact our support team. We also encourage you to seek help from independent organizations such as Gamblers Anonymous or the National Problem Gambling Helpline.

We will not accept liability for losses that we consider to be the result of problem gambling. It is your responsibility to use our responsible gambling tools.`,
  },
  {
    id: "intellectual-property",
    title: "8. Intellectual Property",
    content: `All content on the Platform, including but not limited to text, graphics, logos, icons, images, audio clips, and software, is the property of NovaBet or its content suppliers and is protected by applicable intellectual property laws.

You may not reproduce, distribute, modify, create derivative works from, publicly display, or in any way exploit any of the content on the Platform without our prior written consent.`,
  },
  {
    id: "limitation",
    title: "9. Limitation of Liability",
    content: `To the maximum extent permitted by applicable law, NovaBet and its affiliates, officers, directors, employees, and agents shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the Platform.

Our total liability to you for any direct damages shall not exceed the amount you deposited in the 30 days preceding the claim. Some jurisdictions do not allow limitations on implied warranties or exclusions of liability, so the above limitations may not apply to you.`,
  },
  {
    id: "governing-law",
    title: "10. Governing Law & Disputes",
    content: `These Terms are governed by and construed in accordance with the laws of the jurisdiction in which NovaBet is licensed. Any dispute arising out of or in connection with these Terms shall first be attempted to be resolved through good-faith negotiation.

If a resolution cannot be reached through negotiation within 30 days, the dispute shall be submitted to binding arbitration in accordance with the rules of the relevant arbitration body in our licensing jurisdiction.`,
  },
];

export default function TermsOfService() {
  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="border border-border/60 rounded-2xl bg-card p-6 md:p-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <FileText className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">Terms of Service</h1>
              <p className="text-muted-foreground text-sm mt-0.5">Last updated: May 2026</p>
            </div>
          </div>
          <p className="text-muted-foreground leading-relaxed">
            Please read these Terms of Service carefully before using the NovaBet platform. By accessing or using our services, you agree to be bound by the terms described below.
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
            <div
              key={section.id}
              id={section.id}
              className="border border-border/60 rounded-xl bg-card p-6"
            >
              <h2 className="text-lg font-bold text-white mb-3">{section.title}</h2>
              <div className="text-muted-foreground text-sm leading-relaxed whitespace-pre-line">
                {section.content}
              </div>
            </div>
          ))}
        </div>

        <p className="text-center text-xs text-muted-foreground/50 pb-4">
          © 2026 NovaBet. All rights reserved. These Terms were last updated in May 2026.
        </p>
      </div>
    </MainLayout>
  );
}
