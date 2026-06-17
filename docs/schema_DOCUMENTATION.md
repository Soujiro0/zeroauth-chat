# Database Schema Documentation

This document outlines the structure of the MySQL database used by the Simple Messaging App, including the new modifications required for the **Private Chat Rooms** feature.

## Database Name
`local_chat`

---

## 1. Table: `messages`
Stores all the chat messages, including text, images, audio, and video.

| Column Name | Data Type | Nullable | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | INT (Auto Increment) | NO | | Primary Key. Unique identifier for the message. |
| `room_id` | VARCHAR(50) | NO | 'global' | The unique identifier for the chat room. If no room is specified, it defaults to 'global'. |
| `username` | VARCHAR(255) | NO | | The name of the user who sent the message. |
| `content` | TEXT | NO | | The text content of the message, OR the relative URL for media uploads (e.g., `/uploads/videos/123.mp4`). |
| `type` | ENUM('text', 'image', 'audio', 'video') | NO | 'text' | The type of the message payload. |
| `created_at` | TIMESTAMP | NO | CURRENT_TIMESTAMP | The exact time the message was received by the database. |

### Note on Migrations
The following script was used to migrate the original schema to support rooms and video:
```sql
ALTER TABLE messages 
ADD COLUMN room_id VARCHAR(50) NOT NULL DEFAULT 'global',
MODIFY COLUMN type ENUM('text', 'image', 'audio', 'video') NOT NULL DEFAULT 'text';
```

---

## 2. Table: `reactions`
Stores emoji reactions attached to specific messages.

| Column Name | Data Type | Nullable | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | INT (Auto Increment) | NO | | Primary Key. Unique identifier for the reaction record. |
| `message_id` | INT | NO | | Foreign Key linking to `messages.id`. Determines which message was reacted to. |
| `username` | VARCHAR(255) | NO | | The name of the user who reacted. |
| `emoji` | VARCHAR(255) | NO | | The actual emoji string (e.g., '❤️', '😂'). |
| `created_at` | TIMESTAMP | NO | CURRENT_TIMESTAMP | When the reaction was added. |

### Constraints
- `message_id` is an index for fast lookups.
- Typically, a unique constraint on `(message_id, username)` is enforced so a single user cannot leave multiple of the *same* reaction on a single message.
