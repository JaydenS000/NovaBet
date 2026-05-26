import { MainLayout } from "@/components/layout/main-layout";
import { Cookie } from "lucide-react";

const cookieTypes = [
  {
    type: "Strictly Necessary",
    color: "text-primary bg-primary/10 border-primary/20",
    canDisable: false,
    description: "These cookies are essential for the platform to function correctly. They enable core functionality such as authentication, session management, and security. The platform cannot function properly without these cookies.",
    examples: [
      "Session authentication token",
      "CSRF protection token",
      "Load balancer routing",
      "Cookie consent preference",
    ],
  },
  {
    type: "Performance & Analytics",
    color: "text-blue-400 bg-blue-500/10 border-blue-500/20",
    canDisable: true,
    description: "These cookies help us understand how visitors interact with the platform by collecting and reporting information anonymously. This helps us improve performance and user experience.",
    examples: [
      "Page view tracking",
      "Session duration",
      "Feature usage analytics",
      "Error monitoring",
    ],
  },
  {
    type: "Functional",
    color: "text-purple-400 bg-purple-500/10 border-purple-500/20",
    canDisable: true,
    description: "These cookies enable enhanced functionality and personalization, such as remembering your preferences and settings. Disabling them may affect the functionality of some platform features.",
    examples: [
      "Language preference",
      "UI layout preferences",
      "Sidebar state (collapsed/expanded)",
      "Notification settings",
    ],
  },
  {
    type: "Marketing & Targeting",
    color: "text-amber-400 bg-amber-500/10 border-amber-500/20",
    canDisable: true,
    description: "These cookies are used to deliver relevant promotions and advertisements. They track visits across websites to build a profile of your interests. Disabling them will not affect your ability to use the platform.",
    examples: [
      "Affiliate tracking",
      "Retargeting pixels",
      "Promotional campaign tracking",
      "Referral attribution",
    ],
  },
];

export default function CookiePolicy() {
  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="border border-border/60 rounded-2xl bg-card p-6 md:p-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
              <Cookie className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">Cookie Policy</h1>
              <p className="text-muted-foreground text-sm mt-0.5">Last updated: May 2026</p>
            </div>
          </div>
          <p className="text-muted-foreground leading-relaxed">
            This Cookie Policy explains how NovaBet uses cookies and similar tracking technologies when you use our platform. By using the platform, you consent to our use of cookies in accordance with this policy.
          </p>
        </div>

        {/* What are cookies */}
        <div className="border border-border/60 rounded-xl bg-card p-6">
          <h2 className="text-lg font-bold text-white mb-3">What Are Cookies?</h2>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Cookies are small text files that are stored on your device when you visit a website. They are widely used to make websites work more efficiently, to provide analytics data, and to enable personalization features. Cookies may be "session cookies" (deleted when you close your browser) or "persistent cookies" (retained for a defined period).
          </p>
        </div>

        {/* Cookie Types */}
        <div>
          <h2 className="text-xl font-bold text-white mb-4">Types of Cookies We Use</h2>
          <div className="space-y-4">
            {cookieTypes.map((cookie) => (
              <div key={cookie.type} className="border border-border/60 rounded-xl bg-card overflow-hidden">
                <div className="p-5 border-b border-border/40">
                  <div className="flex items-center justify-between mb-2">
                    <span className={`inline-flex items-center text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${cookie.color}`}>
                      {cookie.type}
                    </span>
                    <span className={`text-xs font-semibold ${cookie.canDisable ? "text-muted-foreground" : "text-primary"}`}>
                      {cookie.canDisable ? "Can be disabled" : "Always active"}
                    </span>
                  </div>
                  <p className="text-muted-foreground text-sm leading-relaxed">{cookie.description}</p>
                </div>
                <div className="p-5">
                  <p className="text-xs font-semibold text-muted-foreground/60 uppercase tracking-widest mb-2">Examples</p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {cookie.examples.map((ex, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <div className="w-1 h-1 rounded-full bg-white/20 flex-shrink-0" />
                        {ex}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Managing Cookies */}
        <div className="border border-border/60 rounded-xl bg-card p-6">
          <h2 className="text-lg font-bold text-white mb-3">Managing Your Cookie Preferences</h2>
          <div className="text-muted-foreground text-sm leading-relaxed space-y-3">
            <p>
              You can manage your cookie preferences at any time through your browser settings. Most browsers allow you to refuse or delete cookies. The methods for doing so vary by browser, so please refer to your browser's help documentation.
            </p>
            <p>
              <strong className="text-white">Note:</strong> Disabling strictly necessary cookies may prevent you from accessing the platform or certain features. Disabling other categories of cookies will not prevent access but may limit your experience.
            </p>
            <p>
              For instructions on managing cookies in common browsers:
            </p>
            <ul className="space-y-1 ml-4">
              {["Google Chrome", "Mozilla Firefox", "Apple Safari", "Microsoft Edge"].map((browser) => (
                <li key={browser} className="flex items-center gap-2">
                  <div className="w-1 h-1 rounded-full bg-primary/60 flex-shrink-0" />
                  {browser} — visit the browser's help center or settings menu
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Third Party */}
        <div className="border border-border/60 rounded-xl bg-card p-6">
          <h2 className="text-lg font-bold text-white mb-3">Third-Party Cookies</h2>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Some cookies on our platform may be set by third-party service providers, including analytics providers and payment processors. These third parties have their own privacy policies. We do not control these cookies and are not responsible for their use. Where third-party cookies are used, we will ensure that appropriate consent mechanisms are in place.
          </p>
        </div>

        {/* Updates */}
        <div className="border border-border/60 rounded-xl bg-card p-6">
          <h2 className="text-lg font-bold text-white mb-3">Updates to This Policy</h2>
          <p className="text-muted-foreground text-sm leading-relaxed">
            We may update this Cookie Policy from time to time to reflect changes in our practices or for other operational, legal, or regulatory reasons. We will notify you of any significant changes by posting a notice on the platform.
          </p>
        </div>

        <p className="text-center text-xs text-muted-foreground/50 pb-4">
          For questions about cookies, contact privacy@novabet.com
        </p>
      </div>
    </MainLayout>
  );
}
