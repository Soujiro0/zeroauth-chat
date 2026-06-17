const mysql = require('mysql2');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root', 
    password: '', 
    database: 'local_chat'
});

db.connect((err) => {
    if (err) throw err;
    console.log('[SYS] Database connected successfully.');
});

// Export the connection so models can use it
module.exports = db;