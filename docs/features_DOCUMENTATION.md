# Features Documentation

This document summarizes the primary user-facing features and architectural highlights of the application, including our zero-registration identity model, real-time grid rooms, direct messaging, and rich media sharing.

---

## 1. Zero-Registration & Ephemeral Identity
- **Accountless Onboarding**: Users connect without passwords, email verifications, or persistent database profiles.
- **UUID Session Binding**: Identity is anchored to a secure `crypto.randomUUID()` generated on first visit and stored in browser `localStorage` (`chat_uuid`, `chat_username`, `chat_tag`, `chat_color`).
- **Deterministic & Custom Badges**: Each user receives a unique 4-character tag (e.g., `#1A2B`) derived from their UUID. During onboarding, users can customize their avatar badge from a curated 10-color Messenger palette (`#0084FF`, `#10B981`, `#8B5CF6`, etc.).
- **Session Continuity**: Reconnecting from the same device automatically restores the exact username, tag, and custom color badge across all connected rooms.

---

## 2. 2-Step Onboarding Wizard (`/`)
- **Step 1 (`Choose Display Name`)**: A clean, focused entry screen asking what peers should call the user.
- **Step 2 (`Customize Identity & Live Preview`)**: Features an interactive live-preview card (`[ Avatar ] Alex #A54C • Active online peer`) and a 10-color swatch picker so users can verify their appearance before joining the chat.
- **Dedicated Info Screen (`How it works`)**: Accessible via the top header (`Info` button), explaining the zero-registration architecture, instant grid peers, and 7-day auto-pruning without cluttering the setup card.

---

## 3. Real-Time Channels & Instant Click-to-DM
- **Multi-Room & `#Global` Grid**: Users start in the `#Global` channel (`/chat`) and can create or join custom topic channels (e.g., `#Tech`, `#Gaming`).
- **Global Online Users Rosters**: Every connected socket on the server appears in the **Users** tab across all channels, providing immediate visibility of active peers.
- **Instant Click-to-DM**: Clicking any online user launches a private 1-on-1 Direct Message room (`dm_[uuid1]_[uuid2]`) instantly without friend requests or invitations.
- **Unread Badges**: Real-time notifications and unread counters track activity inside channels or DMs that the user is not currently viewing.

---

## 4. WebRTC Voice & Video Calling
- **Direct Peer-to-Peer Signaling**: Integrated 1-click voice (`Audio`) and video (`Camera`) calls directly from the DM header or user cards.
- **Low-Latency Signaling**: Socket.io handles instant SDP offer/answer exchanges and ICE candidate negotiation (`call_user`, `accept_call`, `ice_candidate`, `end_call`).
- **Interactive Call Overlay**: Displays remote/local video streams, mute controls, camera toggles, and custom colored avatar fallbacks when video is turned off.

---

## 5. 7-Day Auto-Pruning Retention Policy
- **Privacy by Design**: To maintain absolute privacy and keep database storage lightweight, all direct messages (`dm_%`) are automatically pruned and deleted after 7 days of inactivity (`pruneOldDMs`).

---

## 6. Rich Media Uploads
The app supports robust, optimized media sharing with a unified upload interface (`uploadRoutes` & `uploadController`).

### Images
- Uploaded images are automatically converted to modern `.webp` format and resized (max 1920px width) by the server (`sharp`) to conserve bandwidth.

### Videos
- Video uploads (up to 100MB) are compressed server-side using FFmpeg (`fluent-ffmpeg` to H.264 MP4, max 720p height, CRF 28).
- A static `.webp` thumbnail is generated automatically so chat timelines stay smooth and responsive.

### Audio & Voice Notes
- Users can record voice notes directly in the browser with real-time microphone visualization.
- Audio is converted to high-compatibility MP3 format server-side before delivery.

---

## 7. Upload Progress & Glassmorphism Previews
- **Ghost Bubble Progress Ring**: Large uploads display an immediate blurred preview in the chat timeline overlaid with a dynamic SVG progress circle updating in real time (`onProgress`).
- **Glassmorphism Preview Modal**: Clicking any image or video opens a fullscreen backdrop-blurred modal with scaling controls, video playback, and a direct download button.

---

## 8. Emoji Reactions & Infinite Scroll History
- **Interactive Reactions**: Long-press (mobile) or right-click (desktop) opens a floating emoji menu. Reactions toggle dynamically and cluster cleanly at the bottom-right of message bubbles.
- **Infinite Scroll**: Scrolling to the top of the chat timeline automatically fetches the next 20 older messages from the database (`request_history`), maintaining exact scroll height.
