import { MainLayout } from "@/components/layout/main-layout";
import { Shield, ChevronRight } from "lucide-react";

const sections = [
  {
    id: "overview",
    title: "1. Overview",
    content: `NovaBet ("we", "us", or "our") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your personal information when you use our platform.

By registering an account or using our services, you consent to the data practices described in this policy. If you do not agree with the terms of this policy, please do not use the Platform.`,
  },
  {
    id: "information-collected",
    title: "2. Information We Collect",
    content: `We collect the following categories of information:

Personal Identification Information:
• Full name, date of birth, and national identification number (for KYC verification)
• Email address and phone number
• Billing and mailing address
• Government-issued ID documents (as required for verification)

Financial Information:
• Payment method details (processed securely via our payment providers)
• Transaction history (deposits, withdrawals, wagers, winnings)

Technical Information:
• IP address and device identifiers
• Browser type, operating system, and device type
• Session data, log files, and cookies
• Geolocation data (to verify eligibility by jurisdiction)

Behavioral Information:
• Gameplay activity, betting history, and session durations
• Navigation patterns and feature usage`,
  },
  {
    id: "use-of-information",
    title: "3. How We Use Your Information",
    content: `We use the information we collect for the following purposes:

• Account Management: To create and manage your account, authenticate your identity, and provide customer support.
• Service Delivery: To process transactions, deliver winnings, apply bonuses, and operate the platform.
• Legal Compliance: To comply with our licensing obligations, anti-money laundering (AML) regulations, and know-your-customer (KYC) requirements.
• Fraud Prevention: To detect, prevent, and investigate fraudulent activity and unauthorized access.
• Responsible Gambling: To monitor for signs of problem gambling and enforce self-exclusion requests.
• Communications: To send transactional emails, account alerts, promotional offers (where consent is given), and policy updates.
• Analytics: To improve the platform, personalize your experience, and optimize our services.`,
  },
  {
    id: "data-sharing",
    title: "4. Data Sharing & Disclosure",
    content: `We do not sell, rent, or trade your personal information to third parties. We may share your data in the following circumstances:

• Service Providers: With trusted third-party providers (payment processors, ID verification services, analytics providers) who assist in operating the platform, subject to confidentiality agreements.
• Legal Obligations: When required by law, regulation, court order, or government authority.
• Fraud & Security: With law enforcement or regulatory bodies when we suspect fraud, money laundering, or other illegal activity.
• Business Transfers: In the event of a merger, acquisition, or sale of assets, your data may be transferred to the new entity, subject to this policy.

We require all third parties to implement appropriate security measures to protect your personal data.`,
  },
  {
    id: "data-retention",
    title: "5. Data Retention",
    content: `We retain your personal information for as long as your account is active and for a period thereafter as required by applicable law — typically five (5) years following account closure, in accordance with anti-money laundering and gaming regulations.

Transaction records are retained for a minimum of seven (7) years. If you request account deletion, we will anonymize or delete data that is not required to be retained by law.`,
  },
  {
    id: "your-rights",
    title: "6. Your Rights",
    content: `Depending on your jurisdiction, you may have the following rights regarding your personal data:

• Right of Access: Request a copy of the personal data we hold about you.
• Right of Rectification: Request correction of inaccurate or incomplete data.
• Right of Erasure: Request deletion of your data, subject to legal retention obligations.
• Right to Restrict Processing: Request that we limit how we use your data.
• Right to Data Portability: Receive your data in a structured, machine-readable format.
• Right to Object: Object to processing based on legitimate interests.
• Right to Withdraw Consent: Withdraw consent for marketing communications at any time.

To exercise any of these rights, contact us at privacy@novabet.com.`,
  },
  {
    id: "cookies",
    title: "7. Cookies & Tracking Technologies",
    content: `We use cookies and similar tracking technologies to operate the Platform. Please refer to our Cookie Policy for full details on the types of cookies we use, their purpose, and how to manage your preferences.`,
  },
  {
    id: "security",
    title: "8. Data Security",
    content: `We implement industry-standard technical and organizational security measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction. These measures include encryption of data in transit (TLS), access controls, and regular security assessments.

Despite these measures, no method of transmission over the Internet is 100% secure. You are responsible for keeping your account credentials confidential.`,
  },
  {
    id: "contact",
    title: "9. Contact Us",
    content: `If you have questions or concerns about this Privacy Policy or your personal data, please contact our Data Protection Officer at:

Email: privacy@novabet.com
Support: Use the Help Center for all privacy-related inquiries.

We will respond to all requests within 30 days.`,
  },
];

export default function PrivacyPolicy() {
  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="border border-border/60 rounded-2xl bg-card p-6 md:p-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <Shield className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">Privacy Policy</h1>
              <p className="text-muted-foreground text-sm mt-0.5">Last updated: May 2026</p>
            </div>
          </div>
          <p className="text-muted-foreground leading-relaxed">
            Your privacy matters to us. This policy explains how NovaBet collects, uses, and protects your personal information.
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
          © 2026 NovaBet. All rights reserved. Privacy Policy last updated May 2026.
        </p>
      </div>
    </MainLayout>
  );
}
