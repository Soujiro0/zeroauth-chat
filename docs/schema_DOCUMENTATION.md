# Database Schema Documentation

This document outlines the MySQL database schema and configuration used by the application, including support for multi-room channels, direct messages (`dm_%`), rich media uploads, and our 7-day privacy auto-pruning policy.

---

## Environment & Connection Configuration (`config/db.js`)
The connection is configured dynamically using `dotenv` via `.env` (with fallbacks for local development):

| Environment Variable | Default Value | Description |
| :--- | :--- | :--- |
| `DB_HOST` | `localhost` | MySQL Server hostname or IP |
| `DB_PORT` | `3306` | MySQL Server port |
| `DB_USER` | `root` | Database user account |
| `DB_PASSWORD` | *(empty)* | Database user password |
| `DB_NAME` | `local_chat` | Primary database name |

---

## 1. Table: `messages`
Stores all chat timeline records across global channels (`#Global`), topic channels (`#Tech`), and Direct Messages (`dm_[uuid1]_[uuid2]`).

| Column Name | Data Type | Nullable | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INT` (Auto Increment) | NO | | Primary Key. Unique identifier for the message. |
| `room_id` | `VARCHAR(50)` | NO | `'global'` | Namespace identifier (`'global'`, custom channel name, or `'dm_[uuid1]_[uuid2]'`). |
| `username` | `VARCHAR(255)` | NO | | Display name of the sender at the time of sending. |
| `content` | `TEXT` | NO | | Text payload OR relative URL path for uploaded media (`/uploads/videos/...`). |
| `type` | `ENUM('text', 'image', 'audio', 'video')` | NO | `'text'` | Payload media classification. |
| `created_at` | `TIMESTAMP` | NO | `CURRENT_TIMESTAMP` | Exact timestamp when the message was inserted. |

### Retention & Auto-Pruning (`DM_PRUNE_DAYS=7`)
Per our zero-registration privacy policy, messages inside Direct Message namespaces (`room_id LIKE 'dm_%'`) older than 7 days (`created_at < NOW() - INTERVAL 7 DAY`) are automatically purged from the `messages` table via periodic pruning checks (`pruneOldDMs`).

---

## 2. Table: `reactions`
Stores emoji reactions attached to specific message IDs.

| Column Name | Data Type | Nullable | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INT` (Auto Increment) | NO | | Primary Key. Unique identifier for the reaction. |
| `message_id` | `INT` | NO | | Foreign Key indexing back to `messages.id`. |
| `username` | `VARCHAR(255)` | NO | | Display name of the reacting user. |
| `emoji` | `VARCHAR(255)` | NO | | Emoji character payload (`❤️`, `😂`, `🔥`, etc.). |
| `created_at` | `TIMESTAMP` | NO | `CURRENT_TIMESTAMP` | When the reaction was placed. |

### Indexes & Performance
- `message_id` is indexed for fast join and lookup operations during history requests (`request_history`).
- Toggling: If a user clicks an existing emoji reaction they already placed on the same `message_id`, the server deletes the existing record rather than inserting a duplicate.
