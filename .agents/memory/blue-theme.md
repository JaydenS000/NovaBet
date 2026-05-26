---
name: Blue theme migration
description: NovaBet was migrated from green/emerald to blue; what changed and what intentionally stayed green
---

**CSS Variables (index.css):** `--primary: 217 91% 60%` (blue), `--primary-foreground: 0 0% 100%`. All sidebar/ring/shadow vars updated to blue rgba values.

**Files updated:** home.tsx, announcement-bar.tsx, live-feed.tsx, kyc-verification.tsx, toaster.tsx — all brand emerald → blue/primary.

**Intentionally kept green (semantic UX):**
- Game win indicators in crash-game, dice-game, mines-game, plinko-game, blackjack-game
- Bet-slip "won" state
- Prediction game's "green" choice (it's literally the game mechanic name)
- Chat online indicator dot (status indicator, not brand)
- Wallet tx colors for tip_received/rain_received (emerald = received money = positive)

**Why:** Green for wins and red for losses is standard gambling UX that players expect. Blue is the brand accent only.
