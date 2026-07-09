-- ============================================================================
-- ZeroAuth Chat Database Schema Migration (`migrations/init.sql`)
-- Multi-room channels, direct messages (dm_%), rich media, & 7-day pruning.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS local_chat;
USE local_chat;

-- ----------------------------------------------------------------------------
-- 1. Table: `messages`
-- Stores chat records for global/custom channels and ephemeral direct messages.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    room_id VARCHAR(50) NOT NULL DEFAULT 'global',
    username VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    type ENUM('text', 'image', 'audio', 'video') NOT NULL DEFAULT 'text',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_room_id (room_id),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. Table: `reactions`
-- Stores emoji reactions attached to specific message IDs.
-- Cascades on message delete so pruned messages automatically purge reactions.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    message_id INT NOT NULL,
    username VARCHAR(255) NOT NULL,
    emoji VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (message_id) REFERENCES messages(id) ON DELETE CASCADE,
    UNIQUE KEY uk_message_user (message_id, username),
    INDEX idx_message_id (message_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
