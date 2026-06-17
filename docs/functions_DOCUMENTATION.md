# Functions Documentation

This document outlines the core logic and functions of the application, including the isolating of users into Private Chat Rooms.

## 1. Socket.io Event Handlers (`socketManager.js`)

### `join_room`
- **Payload:** `{ username: string, roomId: string }`
- **Logic:** 
  1. Registers the user's socket into the specified room: `socket.join(roomId)`.
  2. Updates `userState` to map the socket ID to `{ username, roomId }`.
  3. Broadcasts the updated online users list specifically to `roomId` using `io.to(roomId).emit('online_users', ...)` so users only see who is in their room.

### `chat_message`
- **Payload:** `{ roomId: string, username: string, content: string, type: string, thumbnail?: string }`
- **Logic:**
  1. Intercepts the message payload and calls `saveMessage(roomId, username, ...)`.
  2. Upon DB success, emits the finalized message back to the room: `io.to(roomId).emit('chat_message', messageData)`.

### `request_history`
- **Payload:** `{ roomId: string, beforeId: int | null }`
- **Logic:**
  1. Queries the DB for the 20 most recent messages where `room_id = roomId`. If `beforeId` is provided, fetches older messages.
  2. Queries the DB for all reactions attached to those 20 messages.
  3. Returns the aggregated payload to the requesting socket: `socket.emit('history_response', ...)`.

### `typing` / `stop_typing`
- **Payload:** `{ roomId: string, username: string }`
- **Logic:** Broadcasts the typing status only to other members of the room: `socket.to(roomId).emit('user_typing', username)`.

---

## 2. API Controllers (`uploadController.js`)

### `uploadImage` / `uploadVideo` / `uploadAudio`
- **Logic:**
  1. Multer intercepts the multipart form data and buffers the file in RAM (up to 100MB).
  2. The controller takes the buffer and processes it:
     - **Images**: Passed to `sharp` to convert to WebP, resize (max 1920px width), and save to disk.
     - **Video**: Buffer written to temp file, processed via `fluent-ffmpeg` to MP4 (H.264, max 720p height, CRF 28), thumbnail extracted, and saved to disk. Temp file is deleted.
     - **Audio**: Buffer streamed to `fluent-ffmpeg` to convert to high-compatibility MP3.
  3. Returns the public URL(s) to the frontend.

---

## 3. Frontend Core Hooks & Utilities

### `useSocket()` (`SocketContext.jsx`)
- Initializes a single, global Socket.io client instance connected to the Node server.
- Provides the `socket` object to any React component that needs to listen or emit events.

### `uploadFile()` (`api.js`)
- **Parameters:** `file (File/Blob)`, `type (string)`, `onProgress (function)`
- **Logic:** 
  1. Constructs `FormData`.
  2. Initializes `XMLHttpRequest`.
  3. Attaches the `onProgress` callback to `xhr.upload.onprogress` to calculate the percentage of bytes sent.
  4. Resolves the final JSON response containing the file URL.

### `ChatPage.jsx` Event Loop
- Coordinates the UI state based on Socket events.
- Maintains `messages` array, `typingUsers` array, and `pendingUploads` array.
- On mount, reads the `roomId` from the URL parameter and explicitly joins the room.
