# Features Documentation

This document summarizes the primary user-facing features of the Simple Messaging App, including the Private Chat Rooms functionality.

## 1. Private Chat Rooms
- **Lobby Interface**: Users land on a clean Lobby screen where they define their identity (Username) and the specific Chat Room they wish to join.
- **Isolated Communication**: Chat rooms are fully segregated. Messages sent, reactions dropped, and typing indicators shown in one room will not bleed over into another.
- **Contextual Online Users**: The "Active Users" sidebar specifically lists only the people currently connected to your room, providing true presence awareness.
- **URL Sharing**: Rooms are routed via `/chat/:roomId`, meaning users can easily share a link (e.g., `http://localhost:3000/chat/secret-project`) to invite others directly to their room.

## 2. Rich Media Uploads
The app supports robust, optimized media sharing with a unified upload button.

### Images
- Uploaded images are automatically converted to modern `.webp` format and resized (max 1920px width) by the server to conserve bandwidth.

### Video
- Video uploads (up to 100MB) are compressed server-side using FFmpeg (H.264 MP4, max 720p).
- A static `.webp` thumbnail is generated automatically.
- In the chat, videos render as thumbnails with a play button overlay to keep the timeline clean and performant.

### Audio & Voice Notes
- Users can record voice notes directly in the browser. 
- A real-time audio visualizer displays microphone input during recording.
- Before sending, users can listen to a playback of their voice note.
- Audio is converted to high-compatibility MP3 format server-side.

## 3. Upload Progress Indicator
- When uploading large files (like videos), a temporary "ghost" bubble instantly appears in the chat.
- It features a blurred preview of the media overlaid with a sleek, circular SVG progress ring that fills up in real-time as the file uploads to the server.
- Once the upload completes and is processed, it transitions seamlessly into the final message bubble.

## 4. Media Preview Modal
- Clicking an image or video in the chat timeline opens a premium, fullscreen "glassmorphism" modal.
- Images scale to fit the viewport.
- Videos auto-play with standard browser controls.
- The modal features a dark, blurred backdrop, a dedicated download button, and can be closed by clicking outside or pressing the `Escape` key.

## 5. Emoji Reactions
- Users can long-press (mobile) or right-click (desktop) any message to open a floating reaction menu.
- A curated set of emojis can be attached to messages.
- If a user reacts with the same emoji twice, their reaction is removed (toggled).
- Reactions appear dynamically clustered at the bottom-right corner of the message bubbles.

## 6. Infinite Scroll History
- When scrolling to the top of the chat, the app automatically requests the next 20 older messages from the database and prepends them seamlessly to the chat timeline, preserving the scroll position.
