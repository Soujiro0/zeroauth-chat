const db = require('../config/db');

const getHistory = (roomId, beforeId, callback) => {
    let query = '';
    let params = [];

    // If beforeId exists, fetch older messages. Otherwise, fetch the 20 latest.
    if (beforeId) {
        query = `SELECT * FROM (SELECT * FROM messages WHERE room_id = ? AND id < ? ORDER BY id DESC LIMIT 20) sub ORDER BY id ASC`;
        params = [roomId, beforeId];
    } else {
        query = `SELECT * FROM (SELECT * FROM messages WHERE room_id = ? ORDER BY id DESC LIMIT 20) sub ORDER BY id ASC`;
        params = [roomId];
    }

    db.query(query, params, callback);
};

const saveMessage = (roomId, username, content, type, callback) => {
    const query = 'INSERT INTO messages (room_id, username, content, type) VALUES (?, ?, ?, ?)';
    db.query(query, [roomId, username, content, type], callback);
};

/**
 * Prunes Direct Message rooms (dm_...) older than 7 days per our zero-registration retention policy.
 */
const pruneOldDMs = (callback) => {
    const query = "DELETE FROM messages WHERE room_id LIKE 'dm_%' AND created_at < NOW() - INTERVAL 7 DAY";
    db.query(query, (err, result) => {
        if (err) {
            console.error('[ERR] Failed to prune old DMs:', err);
        } else if (result && result.affectedRows > 0) {
            console.log(`[SYS] Pruned ${result.affectedRows} old DM messages (>7 days old).`);
        }
        if (callback && typeof callback === 'function') callback(err, result);
    });
};

module.exports = { getHistory, saveMessage, pruneOldDMs };