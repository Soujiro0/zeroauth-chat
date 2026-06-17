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

module.exports = { getHistory, saveMessage };