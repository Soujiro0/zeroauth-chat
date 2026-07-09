require('dotenv').config();
const mysql = require('mysql2');

const db = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'local_chat'
});

db.connect((err) => {
    if (err) {
        console.error('[ERR] Database connection failed:', err.message);
        return;
    }
    console.log('[SYS] Database connected successfully to', process.env.DB_NAME || 'local_chat');
});

module.exports = db;