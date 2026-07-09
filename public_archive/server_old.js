const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mysql = require('mysql2');
const path = require('path');
const { performance } = require('perf_hooks');
const multer = require('multer');
const sharp = require('sharp');
const fs = require('fs');
// Add these two for audio processing
const ffmpeg = require('fluent-ffmpeg');
const { PassThrough } = require('stream');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Setup uploads directory
const uploadsDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const connectedUsers = new Map();

// MySQL Connection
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

app.use(express.static(path.join(__dirname, 'public')));

// Image Upload Endpoint
app.post('/upload', upload.single('image'), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No image uploaded' });

    try {
        const filename = `${Date.now()}.webp`;
        const filepath = path.join(uploadsDir, filename);

        await sharp(req.file.buffer)
            .resize(1920, null, { withoutEnlargement: true })
            .webp({ quality: 80 })
            .toFile(filepath);

        res.json({ url: `/uploads/${filename}` });
    } catch (error) {
        console.error('Error processing image:', error);
        res.status(500).json({ error: 'Failed to process image' });
    }
});

// Audio Upload Endpoint (FFmpeg Processing)
app.post('/upload-audio', upload.single('audio'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No audio uploaded' });

    try {
        const filename = `${Date.now()}.mp3`;
        const filepath = path.join(uploadsDir, filename);

        // Convert Node Buffer to a Readable Stream for FFmpeg
        const bufferStream = new PassThrough();
        bufferStream.end(req.file.buffer);

        // Process audio stream to mp3
        ffmpeg(bufferStream)
            .format('mp3')
            .on('end', () => {
                res.json({ url: `/uploads/${filename}` });
            })
            .on('error', (err) => {
                console.error('Error processing audio with ffmpeg:', err);
                res.status(500).json({ error: 'Failed to process audio' });
            })
            .save(filepath);
    } catch (error) {
        console.error('Error handling audio:', error);
        res.status(500).json({ error: 'Failed to handle audio' });
    }
});

// WebSocket Logic
io.on('connection', (socket) => {
    console.log(`[+] User connected: ${socket.id}`);
    
    connectedUsers.set(socket.id, 'guest');
    broadcastUsers();

    function broadcastUsers() {
        const uniqueUsers = [...new Set(connectedUsers.values())];
        io.emit('online_users', uniqueUsers);
    }

    socket.on('username_change', (newName) => {
        connectedUsers.set(socket.id, newName || 'guest');
        broadcastUsers();
    });

    // Listen for typing events
    socket.on('typing', (username) => {
        socket.broadcast.emit('user_typing', username);
    });

    // Listen for stopped typing events
    socket.on('stop_typing', (username) => {
        socket.broadcast.emit('user_stopped_typing', username);
    });

    // Handle Paginated History Requests
    socket.on('request_history', (beforeId) => {
        let query = '';
        let params = [];

        // If beforeId exists, fetch older messages. Otherwise, fetch latest.
        if (beforeId) {
            query = `SELECT * FROM (SELECT * FROM messages WHERE id < ? ORDER BY id DESC LIMIT 20) sub ORDER BY id ASC`;
            params = [beforeId];
        } else {
            query = `SELECT * FROM (SELECT * FROM messages ORDER BY id DESC LIMIT 20) sub ORDER BY id ASC`;
        }

        db.query(query, params, (err, results) => {
            if (err) throw err;

            if (results.length === 0) {
                return socket.emit('history_response', { messages: [], isOlder: !!beforeId });
            }

            // Fetch reactions for these messages
            const messageIds = results.map(m => m.id);
            const reactionsQuery = `SELECT message_id, username, emoji FROM reactions WHERE message_id IN (?)`;
            db.query(reactionsQuery, [messageIds], (err2, reactionRows) => {
                if (err2) throw err2;

                // Group reactions by message_id
                const reactionsMap = {};
                reactionRows.forEach(r => {
                    if (!reactionsMap[r.message_id]) reactionsMap[r.message_id] = [];
                    reactionsMap[r.message_id].push({ username: r.username, emoji: r.emoji });
                });

                // Attach reactions to each message
                const messagesWithReactions = results.map(msg => ({
                    ...msg,
                    reactions: reactionsMap[msg.id] || []
                }));

                socket.emit('history_response', {
                    messages: messagesWithReactions,
                    isOlder: !!beforeId
                });
            });
        });
    });

    socket.on('chat_message', (data) => {
        const startTime = performance.now(); 
        const { username, content, type = 'text' } = data;
        
        const query = 'INSERT INTO messages (username, content, type) VALUES (?, ?, ?)';
        db.query(query, [username, content, type], (err, result) => {
            if (err) throw err;
            
            // Broadcast the message including the new DB ID and empty reactions
            io.emit('chat_message', { id: result.insertId, username, content, type, reactions: [] });

            const endTime = performance.now();
            console.log(`[LOG] ${type} from ${username} | Processed in: ${(endTime - startTime).toFixed(2)}ms`);
        });
    });

    // Handle Reactions
    socket.on('message_reaction', (data) => {
        const { message_id, username, emoji } = data;
        if (!message_id || !username || !emoji) return;

        const query = `INSERT INTO reactions (message_id, username, emoji) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE emoji = VALUES(emoji)`;
        db.query(query, [message_id, username, emoji], (err) => {
            if (err) {
                console.error('[ERR] Reaction save failed:', err);
                return;
            }
            // Broadcast to all clients
            io.emit('new_reaction', { message_id, username, emoji });
            console.log(`[LOG] Reaction ${emoji} from ${username} on msg #${message_id}`);
        });
    });

    // Handle Reaction Removal
    socket.on('remove_reaction', (data) => {
        const { message_id, username } = data;
        if (!message_id || !username) return;

        const query = `DELETE FROM reactions WHERE message_id = ? AND username = ?`;
        db.query(query, [message_id, username], (err) => {
            if (err) {
                console.error('[ERR] Reaction delete failed:', err);
                return;
            }
            io.emit('reaction_removed', { message_id, username });
            console.log(`[LOG] Reaction removed by ${username} on msg #${message_id}`);
        });
    });

    socket.on('disconnect', () => {
        console.log(`[-] User disconnected: ${socket.id}`);
        connectedUsers.delete(socket.id);
        broadcastUsers();
    });
});

const PORT = 3000;
server.listen(PORT, '0.0.0.0', () => {
    console.log(`[SYS] Server running on port ${PORT}`);
});