const { performance } = require('perf_hooks');
const { addUser, removeUser, getUser, getUsersInRoom, isInCall, setActiveCall, clearActiveCall, getActiveCall } = require('./userState');
const { getHistory, saveMessage } = require('../models/messageModel');
const { getReactionsForMessages, saveReaction, removeReaction } = require('../models/reactionModel');

module.exports = (io) => {
    io.on('connection', (socket) => {
        console.log(`[+] User connected: ${socket.id}`);

        socket.on('join_room', ({ username, roomId }) => {
            const room = roomId || 'global';
            
            const prevUser = getUser(socket.id);
            if (prevUser && prevUser.roomId && prevUser.roomId !== room) {
                socket.leave(prevUser.roomId);
                removeUser(socket.id);
                io.to(prevUser.roomId).emit('online_users', getUsersInRoom(prevUser.roomId));
            }

            socket.join(room);
            addUser(socket.id, username, room);
            io.to(room).emit('online_users', getUsersInRoom(room));
        });

        socket.on('typing', ({ username, roomId }) => socket.to(roomId || 'global').emit('user_typing', username));
        socket.on('stop_typing', ({ username, roomId }) => socket.to(roomId || 'global').emit('user_stopped_typing', username));

        socket.on('request_history', ({ roomId, beforeId }) => {
            const room = roomId || 'global';
            getHistory(room, beforeId, (err, results) => {
                if (err) return console.error('History fetch error:', err);
                
                if (!results || results.length === 0) {
                    return socket.emit('history_response', { messages: [], isOlder: !!beforeId });
                }

                // Fetch reactions specifically for these 20 loaded messages
                const messageIds = results.map(m => m.id);
                getReactionsForMessages(messageIds, (err2, reactionRows) => {
                    if (err2) return console.error('Reactions fetch error:', err2);

                    const reactionsMap = {};
                    reactionRows.forEach(r => {
                        if (!reactionsMap[r.message_id]) reactionsMap[r.message_id] = [];
                        reactionsMap[r.message_id].push({ username: r.username, emoji: r.emoji });
                    });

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
            const { roomId, username, content, type = 'text', thumbnail } = data;
            const room = roomId || 'global';
            
            saveMessage(room, username, content, type, (err, result) => {
                if (err) return console.error('Message save error:', err);
                
                const msgPayload = { id: result.insertId, username, content, type, reactions: [] };
                if (thumbnail) msgPayload.thumbnail = thumbnail;
                
                io.to(room).emit('chat_message', msgPayload);

                const endTime = performance.now();
                console.log(`[LOG] ${type} from ${username} in ${room} | Processed in: ${(endTime - startTime).toFixed(2)}ms`);
            });
        });

        socket.on('message_reaction', (data) => {
            const { roomId, message_id, username, emoji } = data;
            const room = roomId || 'global';
            if (!message_id || !username || !emoji) return;

            saveReaction(message_id, username, emoji, (err) => {
                if (err) return console.error('[ERR] Reaction save failed:', err);
                io.to(room).emit('new_reaction', { message_id, username, emoji });
                console.log(`[LOG] Reaction ${emoji} from ${username} on msg #${message_id} in ${room}`);
            });
        });

        socket.on('remove_reaction', (data) => {
            const { roomId, message_id, username } = data;
            const room = roomId || 'global';
            if (!message_id || !username) return;

            removeReaction(message_id, username, (err) => {
                if (err) return console.error('[ERR] Reaction delete failed:', err);
                io.to(room).emit('reaction_removed', { message_id, username });
                console.log(`[LOG] Reaction removed by ${username} on msg #${message_id} in ${room}`);
            });
        });

        socket.on('call_offer', ({ targetSocketId, offer, callerName }) => {
            if (isInCall(targetSocketId)) {
                return socket.emit('call_busy');
            }
            setActiveCall(socket.id, targetSocketId);
            io.to(targetSocketId).emit('call_incoming', { callerSocketId: socket.id, callerName, offer });
        });

        socket.on('call_answer', ({ callerSocketId, answer }) => {
            io.to(callerSocketId).emit('call_accepted', { answer });
        });

        socket.on('ice_candidate', ({ targetSocketId, candidate }) => {
            io.to(targetSocketId).emit('ice_candidate', { candidate });
        });

        socket.on('call_reject', ({ callerSocketId }) => {
            clearActiveCall(socket.id);
            io.to(callerSocketId).emit('call_rejected');
        });

        socket.on('call_unavailable', ({ callerSocketId }) => {
            clearActiveCall(socket.id);
            io.to(callerSocketId).emit('call_unavailable');
        });

        socket.on('call_end', ({ targetSocketId }) => {
            clearActiveCall(socket.id);
            if (targetSocketId) {
                io.to(targetSocketId).emit('call_ended');
            }
        });

        socket.on('disconnect', () => {
            console.log(`[-] User disconnected: ${socket.id}`);
            const partnerId = getActiveCall(socket.id);
            if (partnerId) {
                io.to(partnerId).emit('call_ended');
                clearActiveCall(socket.id);
            }

            const user = getUser(socket.id);
            if (user) {
                removeUser(socket.id);
                io.to(user.roomId).emit('online_users', getUsersInRoom(user.roomId));
            }
        });
    });
};