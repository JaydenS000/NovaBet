import { MainLayout } from "@/components/layout/main-layout";
import { AlertTriangle, ChevronRight, ShieldCheck } from "lucide-react";

const sections = [
  {
    id: "introduction",
    title: "1. Introduction",
    content: `NovaBet maintains a strict Anti-Money Laundering (AML) and Counter-Terrorism Financing (CTF) policy in compliance with applicable laws and regulations. This policy outlines our commitment to preventing the use of our platform for money laundering, terrorist financing, or any other financial crime.

We operate under the principle that gambling businesses are particularly vulnerable to financial crime. All employees and systems are oriented towards the early detection and reporting of suspicious activities.`,
  },
  {
    id: "obligations",
    title: "2. Our Legal Obligations",
    content: `NovaBet is required to comply with AML/CTF legislation in all jurisdictions in which we operate. Our obligations include:

• Implementing a risk-based approach to customer due diligence (CDD)
• Conducting Know Your Customer (KYC) verification for all registered users
• Monitoring transactions for unusual or suspicious patterns
• Maintaining accurate records of customer identity and transactions for a minimum of 5 years
• Reporting suspicious transactions to the relevant Financial Intelligence Unit (FIU)
• Appointing a designated Money Laundering Reporting Officer (MLRO)
• Training staff to recognize and report suspicious activity`,
  },
  {
    id: "kyc",
    title: "3. Know Your Customer (KYC) Requirements",
    content: `All users are subject to KYC verification before they can process withdrawals. The following documents may be required:

Standard Verification:
• Government-issued photo ID (passport, national identity card, or driver's license)
• Proof of address issued within the last 3 months (utility bill, bank statement)

Enhanced Due Diligence (EDD) — triggered for high-value players or suspicious activity:
• Source of funds documentation
• Source of wealth information
• Enhanced transaction monitoring

We reserve the right to suspend or terminate accounts and freeze funds pending the completion of KYC procedures. Accounts that fail to complete verification will not be permitted to withdraw funds.`,
  },
  {
    id: "risk",
    title: "4. Risk Assessment",
    content: `We assess the risk of each customer relationship and apply a risk-based approach to due diligence:

Low Risk:
• Customers in low-risk jurisdictions with low transaction volumes
• Standard KYC documentation required

Medium Risk:
• Customers with elevated transaction volumes or activity patterns
• Enhanced monitoring and periodic re-verification

High Risk:
• Politically Exposed Persons (PEPs) and their associates
• Customers in high-risk jurisdictions
• Customers subject to adverse media or sanction screening
• Enhanced Due Diligence and senior management approval required`,
  },
  {
    id: "monitoring",
    title: "5. Transaction Monitoring",
    content: `All transactions on the platform are subject to automated and manual monitoring. Our systems are designed to flag the following suspicious activities:

• Large cash equivalent transactions, particularly round-dollar amounts
• Rapid deposits and withdrawals with minimal gambling activity
• Multiple payment methods linked to the same account
• Transactions inconsistent with stated income or employment
• Activity that appears to be structuring (breaking large transactions into smaller ones to avoid reporting thresholds)
• Requests to transfer funds to third parties

Flagged transactions are reviewed by our compliance team. If suspicious activity is confirmed, we are legally required to file a Suspicious Activity Report (SAR) with the relevant authority.`,
  },
  {
    id: "reporting",
    title: "6. Reporting & Whistleblowing",
    content: `NovaBet has designated a Money Laundering Reporting Officer (MLRO) responsible for receiving, investigating, and filing reports on suspicious activity.

Internal Reporting: Employees who suspect money laundering or terrorist financing must immediately report their concerns to the MLRO. Tipping off a suspect is strictly prohibited.

External Reporting: Where a suspicion is confirmed, the MLRO will file a report with the relevant Financial Intelligence Unit without delay.

Whistleblowers: We encourage employees and customers to report suspected financial crime through our confidential reporting channel at compliance@novabet.com.`,
  },
  {
    id: "sanctions",
    title: "7. Sanctions Screening",
    content: `NovaBet screens all customers against relevant sanctions lists, including those maintained by the UN, EU, OFAC (US), OFSI (UK), and other regulatory bodies.

Accounts found to match a sanctioned entity will be immediately frozen, and funds will be held pending guidance from the relevant authority. We will not knowingly provide services to sanctioned individuals or entities.

Sanctions screening is conducted at account registration and on a periodic ongoing basis.`,
  },
  {
    id: "record-keeping",
    title: "8. Record Keeping",
    content: `We maintain comprehensive records of all customer due diligence, transactions, and suspicious activity reports. Records are retained for a minimum of five (5) years following the end of the customer relationship, as required by applicable AML regulations.

All data is stored securely in encrypted systems with restricted access. Records may be disclosed to law enforcement or regulatory authorities as required by law.`,
  },
];

export default function AMLPolicy() {
  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="border border-border/60 rounded-2xl bg-card p-6 md:p-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">AML Policy</h1>
              <p className="text-muted-foreground text-sm mt-0.5">Anti-Money Laundering & Counter-Terrorism Financing Policy — Last updated: May 2026</p>
            </div>
          </div>
          <p className="text-muted-foreground leading-relaxed">
            NovaBet is committed to preventing financial crime. This policy outlines the measures we take to detect, prevent, and report money laundering and terrorist financing.
          </p>
        </div>

        {/* Compliance Badge */}
        <div className="border border-primary/20 rounded-xl bg-primary/5 p-4 flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-primary flex-shrink-0" />
          <p className="text-sm text-muted-foreground">
            <span className="text-white font-semibold">Compliance Commitment: </span>
            NovaBet operates under a licensed and regulated framework. All AML/CTF obligations are monitored by a dedicated compliance team and a designated Money Laundering Reporting Officer (MLRO).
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
          For compliance inquiries, contact compliance@novabet.com
        </p>
      </div>
    </MainLayout>
  );
}
