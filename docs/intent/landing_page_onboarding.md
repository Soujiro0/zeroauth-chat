# Landing Page Onboarding & Identity Flow Intent

## Confirmed Statement of Intent
This document captures the confirmed user intent for the 2-step accountless onboarding wizard and about screen on `/`.

### Outcome
A polished, 2-step onboarding wizard inside the central card on `/` (`[Step 1: Choose Display Name]` -> `[Step 2: Pick Avatar Color & Live Preview]`), plus a separate "About / How it Works" screen accessible via a clean header/footer link.

### User
New and returning visitors who want the tactile, personalized feel of account creation (name + custom badge) without friction, passwords, or registration.

### Why Now
To separate explanatory info ("About") from the identity flow, remove UI clutter, and make accountless entry feel structured and premium.

### Success Criteria
- Users type their display name on Step 1.
- Transition cleanly to Step 2 where they preview their generated tag (`#1A2B`) and pick from 10 vibrant Messenger-style avatar colors (`#0084FF`, `#10B981`, `#8B5CF6`, `#EC4899`, etc.).
- Clicking `Join Chats` saves their selected name and custom avatar color on both client (`localStorage` / `UserContext`) and backend (`socketManager.js` -> `userState.js`).
- "About / How it Works" is accessible as a separate view toggled from the header/footer, keeping the wizard focused.
- Returning users with an existing session have their saved name and color auto-filled so they can either 1-click continue or tweak their identity.

### Constraints
- Must preserve zero-registration UUID session tracking.
- Must sync color instantly across server rosters and live chat messages.

### Out of Scope
- Traditional password/email account registration.
- Database user profiles.
- Multi-page router redirects prior to entering the `/chat` workspace.
