# Functions & Core Logic Documentation

This document outlines the architecture, data structures, and core functional logic of the application across the backend (`Node.js/Socket.io/Express`) and frontend (`React/Vite`).

---

## 1. Zero-Registration Session Management (`sockets/userState.js`)

### `registerUserSession(socketId, uuidInput, usernameInput, avatarColorInput)`
- **Parameters:**
  - `socketId (string)`: Current Socket.io connection identifier.
  - `uuidInput (string)`: Client-supplied UUID or new generation (`crypto.randomUUID()`).
  - `usernameInput (string)`: Display name (defaults to `'Guest'`).
  - `avatarColorInput (string)`: Hex color (`#0084FF`, `#10B981`, etc.) picked during onboarding.
- **Logic:**
  1. Derives or formats the unique `tag` (`#1A2B`) from the last 4 characters of the UUID.
  2. Resolves `avatarColor` from `avatarColorInput` or falls back to `getDeterministicColor(uuid)`.
  3. Checks `connectedUsers` Map (`Map<uuid, SessionObject>`). If an existing session exists for this UUID:
     - Updates `socketId` and updates reverse mapping (`socketToUuid`).
     - Updates `username` and `avatarColor` if changed.
  4. If new session, creates session record:
     ```javascript
     {
       uuid: string,
       username: string,
       tag: string,
       socketId: string,
       activeRooms: Set<string>(['global']),
       currentViewingRoom: string,
       avatarColor: string
     }
     ```
  5. Returns the finalized session object.

### `getOnlineUsersList()`
- **Logic:** Aggregates `connectedUsers` Map values into a clean array of public user profiles (`{ uuid, username, tag, avatarColor }`) broadcasted globally across all sockets.

### `userJoinRoom(socketId, roomId)` / `userLeaveRoom(socketId, roomId)`
- **Logic:** Tracks multi-room memberships inside `activeRooms` Set and manages current `currentViewingRoom` context.

---

## 2. Socket.io Event Handlers (`sockets/socketManager.js`)

### `register_session`
- **Payload:** `{ uuid: string, username: string, avatarColor: string }`
- **Logic:**
  1. Calls `registerUserSession(socket.id, uuid, username, avatarColor)`.
  2. Emits `session_registered` to the calling socket with authoritative `{ uuid, username, tag, avatarColor }`.
  3. Joins the `'global'` channel and broadcasts `io.emit('online_users', getOnlineUsersList())` across all peers.

### `join_room` & `leave_room`
- **Payload (`join_room`):** `{ username: string, roomId: string, uuid: string, avatarColor: string }`
- **Logic:**
  1. Registers session identity and subscribes `socket.join(room)`.
  2. Emits `room_users` to specific channel peers AND broadcasts `io.emit('online_users', getOnlineUsersList())` server-wide so the global online roster reflects new joins immediately.
  3. Triggers `pruneOldDMs()` periodically when users switch rooms.

### `chat_message`
- **Payload:** `{ roomId: string, username: string, content: string, type: string, thumbnail?: string }`
- **Logic:**
  1. Resolves sender's UUID (`socketToUuid.get(socket.id)`) and active session (`connectedUsers.get(uuid)`).
  2. Attaches rich metadata: `uuid`, `tag` (`session.tag`), and `avatarColor` (`session.avatarColor`).
  3. Persists to MySQL (`saveMessage(...)`).
  4. Emits `chat_message` to all sockets subscribed to `roomId` (`io.to(roomId).emit('chat_message', messageData)`).

### `request_history`
- **Payload:** `{ roomId: string, beforeId: int | null }`
- **Logic:**
  1. Calls `messageModel.getHistory(roomId, beforeId)` to retrieve the 20 most recent (or older paginated) messages.
  2. Queries `reactions` table for all emoji reactions tied to fetched message IDs.
  3. Emits `history_response` containing structured messages and reaction maps.

### WebRTC Signaling (`call_user`, `accept_call`, `ice_candidate`, `end_call`)
- **Logic:** Routes point-to-point WebRTC signaling payloads (`offer`, `answer`, `candidate`, `from`, `to`) directly to target sockets (`io.to(targetSocketId).emit(...)`) for zero-latency connection establishment.

---

## 3. Database Models & Pruning (`models/messageModel.js`)

### `getHistory(roomId, beforeId, callback)`
- **Logic:** Executes SQL subqueries with `ORDER BY id DESC LIMIT 20` to fetch clean message history paginated by ID.

### `saveMessage(roomId, username, content, type, callback)`
- **Logic:** Inserts `(room_id, username, content, type)` into `messages`.

### `pruneOldDMs(callback)`
- **Logic:** Executes:
  ```sql
  DELETE FROM messages WHERE room_id LIKE 'dm_%' AND created_at < NOW() - INTERVAL 7 DAY;
  ```
  Automatically cleans up ephemeral Direct Messages to enforce privacy retention.

---

## 4. API Controllers & Media Processing (`controllers/uploadController.js`)

### `uploadImage` / `uploadVideo` / `uploadAudio`
- **Logic:**
  1. `multer` buffers incoming `multipart/form-data` in RAM (up to 100MB).
  2. **Images**: Transformed via `sharp` to compressed `.webp` format (`maxWidth: 1920`) and written to disk.
  3. **Videos**: Processed via `fluent-ffmpeg` into MP4 (`H.264`, `maxHeight: 720`, `CRF: 28`) alongside an automatically generated `.webp` thumbnail frame (`timestamps: ['10%']`).
  4. **Audio**: Streamed through FFmpeg to `.mp3` for maximum cross-browser playback support.
  5. Returns public file and thumbnail URLs.

---

## 5. Frontend Hooks & State Management (`client/src`)

### `UserContext.jsx` (`useUser()`)
- **Logic:**
  - Manages identity state (`username`, `uuid`, `tag`, `avatarColor`).
  - Automatically loads and saves values to `localStorage` (`chat_username`, `chat_uuid`, `chat_tag`, `chat_color`).
  - Emits `register_session` on initialization or whenever identity (`setUsername`, `setAvatarColor`) is modified.

### `CallContext.jsx` (`useCall()`)
- **Logic:**
  - Manages WebRTC `RTCPeerConnection` (`stream`, `remoteStream`, `callState`, `isAudioMuted`, `isVideoOff`).
  - Coordinates SDP negotiation and ICE candidate dispatching over Socket.io.

### `api.js` (`uploadFile()`)
- **Logic:** Wraps `XMLHttpRequest` with real-time `onProgress` callbacks to drive the circular ghost bubble upload progress visualizer.
