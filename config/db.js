require('dotenv').config();
const mysql = require('mysql2');

const connectionConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'local_chat'
};

// Enable SSL/TLS encryption when required by external cloud MySQL providers (e.g. TiDB Cloud, Aiven)
if (process.env.DB_SSL === 'true' || process.env.DB_PORT == 4000) {
    connectionConfig.ssl = {
        minVersion: 'TLSv1.2',
        rejectUnauthorized: true
    };
}

const db = mysql.createConnection(connectionConfig);

const initSchema = (connection) => {
    const createMessagesTable = `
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
    `;

    const createReactionsTable = `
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
    `;

    connection.query(createMessagesTable, (err) => {
        if (err) {
            console.error('[ERR] Failed to initialize messages table:', err.message);
            return;
        }
        connection.query(createReactionsTable, (err2) => {
            if (err2) {
                console.error('[ERR] Failed to initialize reactions table:', err2.message);
            } else {
                console.log('[SYS] Database schema verified/initialized successfully.');
            }
        });
    });
};

db.connect((err) => {
    if (err) {
        console.error('[ERR] Database connection failed:', err.message);
        return;
    }
    console.log('[SYS] Database connected successfully to', process.env.DB_NAME || 'local_chat');
    initSchema(db);
});

module.exports = db;