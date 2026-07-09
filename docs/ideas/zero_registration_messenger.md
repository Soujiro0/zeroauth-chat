# Zero-Registration Mobile-UX Messenger

## Problem Statement
How might we create a zero-friction, mobile-first web instant messenger where users can instantly jump into group channels (Rooms) or 1-on-1 private chats (DMs) using temporary UUID-backed identities, without ever needing account registration, passwords, or persistent friend lists?

## Recommended Direction: "Sleek & Lean" Multi-Room Messenger
We will evolve the application into a dual-navigation mobile messenger:
1. **Zero-Registration Identity (`UUID + Tag`):**
   - On first entry, users input a display name (`Alex`).
   - Server assigns a UUID and short tag (e.g., `Alex#4829`) and returns it to the client, where it is stored in `localStorage`.
   - On refresh or reconnect, `socket.emit('register_session', { uuid, username })` instantly rebinds the socket without losing history or identity.

2. **Presence & Navigation Flow:**
   - **Main Screen (Mobile Viewport):** Two primary tabs/lists:
     - **Rooms (Group Chats / GCs):** Global and custom group channels.
     - **Online Users (Dynamic Contacts):** Real-time list of all currently connected users (`{ uuid, username, tag, status, avatarColor }`). Since we have no persistent friend system, every online user acts as a reachable contact.
   - **Clicking a Room (`join_room`):** Opens group chat using existing `room_id` (`global`, `tech`, etc.).
   - **Clicking an Online User (New DM Logic):**
     - Generates a deterministic, sorted room ID: `const dmRoomId = 'dm_' + [myUuid, targetUuid].sort().join('_');`
     - Emits `join_room` with `dmRoomId`.
     - Reuses **100% of existing message handling** (`chat_message`, `request_history`, `message_reaction`) in `socketManager.js`.

3. **Multi-Room Concurrency (`userState.js` Refactor):**
   - `connectedUsers` will key users by `uuid` instead of `socket.id`.
   - Each user tracks `activeRooms: Set<string>` (subscribed rooms) alongside `currentViewingRoom`.
   - When a message arrives in a room the user is subscribed to but not actively viewing, the client increments a live **unread badge counter** on the room/DM item.

## Key Assumptions to Validate
- [ ] **UUID Storage Resilience:** Users accept that `localStorage` is their account key; if cleared, they start clean with a new UUID.
- [ ] **Socket Reconnection Smoothness:** Keying `connectedUsers` by `uuid` prevents false/duplicate "online user" entries when mobile browsers wake from sleep or switch tabs.
- [ ] **Deterministic DM Security:** Sorting `[uuidA, uuidB]` ensures both parties always land in the exact same private chat room without needing a separate database lookup table.

## MVP Scope (What's In)
- `localStorage` UUID initialization and session restoration on reconnect.
- Refactored `userState.js` keyed by `uuid` supporting multi-room subscriptions and clean presence tracking (`online_users` payload with `#tag` and avatar color).
- Deterministic DM routing (`dm_uuidA_uuidB`) seamlessly integrated with our existing MySQL `messages` and `reactions` tables.
- **Immediate Text Chat & Call Header:** Clicking an online user immediately opens the 1-on-1 text chat room (`dm_...`) with a dedicated **Instant Audio/Video Call button** right in the chat header (`socketManager.js` WebRTC signaling).
- **Automated 7-Day Pruning:** Scheduled query/cleanup task to automatically prune `dm_...` messages older than **7 days** to keep MySQL storage fast and lightweight.
- Mobile-first, vibrant glassmorphism UI with real-time unread badge counts on Rooms and Online Users lists.

## Not Doing (and Why)
- **Account Passwords / Email Verification** — Eliminates onboarding friction; speed of entry is our #1 differentiator.
- **Persistent Friend Requests / Block Lists** — Keeps the social model clean: online users are your immediate network right now.
- **Dedicated `direct_messages` MySQL Table** — Unnecessary duplicate complexity; our `messages.room_id VARCHAR(50)` already supports deterministic `dm_...` IDs perfectly.
- **Offline Push Notifications** — Out of scope for a pure web-based MVP without Service Worker native wrappers.

## Resolved Decisions
- **7-Day DM Pruning:** `dm_...` messages will be automatically pruned from MySQL after 7 days of inactivity to prevent database bloat over time.
- **Immediate Chat + Header Call Action:** Clicking an online user opens text chat instantly, with a prominent Call button located directly in the chat header for seamless WebRTC voice/video initiation.
