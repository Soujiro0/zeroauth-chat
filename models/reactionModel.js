const db = require('../config/db');

const getReactionsForMessages = (messageIds, callback) => {
    // If there are no messages, return an empty array to avoid SQL syntax errors
    if (!messageIds || messageIds.length === 0) {
        return callback(null, []);
    }
    const query = `SELECT message_id, username, emoji FROM reactions WHERE message_id IN (?)`;
    db.query(query, [messageIds], callback);
};

const saveReaction = (messageId, username, emoji, callback) => {
    // ON DUPLICATE KEY ensures users only have one active reaction per message
    const query = `INSERT INTO reactions (message_id, username, emoji) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE emoji = VALUES(emoji)`;
    db.query(query, [messageId, username, emoji], callback);
};

const removeReaction = (messageId, username, callback) => {
    const query = `DELETE FROM reactions WHERE message_id = ? AND username = ?`;
    db.query(query, [messageId, username], callback);
};

module.exports = { getReactionsForMessages, saveReaction, removeReaction };