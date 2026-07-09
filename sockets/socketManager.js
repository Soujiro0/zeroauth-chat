const { performance } = require('perf_hooks');
const { 
    registerUserSession, removeUserBySocket, getUserBySocket, getUserByUuid, 
    getUsersInRoom, getOnlineUsersList, userJoinRoom, userLeaveRoom,
    isInCall, setActiveCall, clearActiveCall, getActiveCall 
} = require('./userState');
const { getHistory, saveMessage } = require('../models/messageModel');
const { getReactionsForMessages, saveReaction, removeReaction } = require('../models/reactionModel');

module.exports = (io) => {
    io.on('connection', (socket) => {
        console.log(`[+] Socket connected: ${socket.id}`);

        socket.on('register_session', ({ uuid, username, avatarColor }) => {
            const session = registerUserSession(socket.id, uuid, username, avatarColor);
            socket.emit('session_registered', {
                uuid: session.uuid,
                username: session.username,
                tag: session.tag,
                avatarColor: session.avatarColor
            });
            socket.join('global');
            io.emit('online_users', getOnlineUsersList());
            console.log(`[SYS] Registered session: ${session.username}${session.tag} (${session.uuid}) on socket ${socket.id}`);
        });

        socket.on('join_room', ({ username, roomId, uuid, avatarColor }) => {
            const room = roomId || 'global';
            const session = registerUserSession(socket.id, uuid, username, avatarColor);

            // Leave previous viewing room if needed or simply join multi-room
            socket.join(room);
            userJoinRoom(socket.id, room);

            io.emit('online_users', getOnlineUsersList());
            io.to(room).emit('room_users', getUsersInRoom(room));
        });

        socket.on('leave_room', ({ roomId }) => {
            const room = roomId || 'global';
            if (room !== 'global') {
                socket.leave(room);
                userLeaveRoom(socket.id, room);
                io.emit('online_users', getOnlineUsersList());
                io.to(room).emit('room_users', getUsersInRoom(room));
            }
        });

        socket.on('typing', ({ username, roomId }) => {
            socket.to(roomId || 'global').emit('user_typing', username);
        });
        
        socket.on('stop_typing', ({ username, roomId }) => {
            socket.to(roomId || 'global').emit('user_stopped_typing', username);
        });

        socket.on('request_history', ({ roomId, beforeId }) => {
            const room = roomId || 'global';
            getHistory(room, beforeId, (err, results) => {
                if (err) return console.error('History fetch error:', err);
                
                if (!results || results.length === 0) {
                    return socket.emit('history_response', { messages: [], isOlder: !!beforeId, roomId: room });
                }

                // Fetch reactions specifically for these loaded messages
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
                        roomId: room,
                        reactions: reactionsMap[msg.id] || []
                    }));

                    socket.emit('history_response', {
                        messages: messagesWithReactions,
                        isOlder: !!beforeId,
                        roomId: room
                    });
                });
            });
        });

        socket.on('chat_message', (data) => {
            const startTime = performance.now(); 
            const { roomId, username, content, type = 'text', thumbnail } = data;
            const room = roomId || 'global';
            const user = getUserBySocket(socket.id);
            
            saveMessage(room, username, content, type, (err, result) => {
                if (err) return console.error('Message save error:', err);
                
                const msgPayload = { 
                    id: result.insertId, 
                    username, 
                    content, 
                    type, 
                    roomId: room,
                    reactions: [],
                    senderUuid: user?.uuid,
                    senderTag: user?.tag,
                    senderColor: user?.avatarColor
                };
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
                io.to(room).emit('new_reaction', { message_id, username, emoji, roomId: room });
                console.log(`[LOG] Reaction ${emoji} from ${username} on msg #${message_id} in ${room}`);
            });
        });

        socket.on('remove_reaction', (data) => {
            const { roomId, message_id, username } = data;
            const room = roomId || 'global';
            if (!message_id || !username) return;

            removeReaction(message_id, username, (err) => {
                if (err) return console.error('[ERR] Reaction delete failed:', err);
                io.to(room).emit('reaction_removed', { message_id, username, roomId: room });
                console.log(`[LOG] Reaction removed by ${username} on msg #${message_id} in ${room}`);
            });
        });

        // WebRTC Signaling with target lookup support (by socketId or targetUuid)
        const resolveTargetSocket = (targetSocketId, targetUuid) => {
            if (targetUuid) {
                const targetUser = getUserByUuid(targetUuid);
                if (targetUser && targetUser.socketId) return targetUser.socketId;
            }
            return targetSocketId;
        };

        socket.on('call_offer', ({ targetSocketId, targetUuid, offer, callerName }) => {
            const resolvedSocketId = resolveTargetSocket(targetSocketId, targetUuid);
            if (!resolvedSocketId) return socket.emit('call_rejected');

            if (isInCall(resolvedSocketId)) {
                return socket.emit('call_busy');
            }
            setActiveCall(socket.id, resolvedSocketId);
            const callerUser = getUserBySocket(socket.id);
            io.to(resolvedSocketId).emit('call_incoming', { 
                callerSocketId: socket.id, 
                callerName: callerName || callerUser?.username, 
                callerUuid: callerUser?.uuid,
                offer 
            });
        });

        socket.on('call_answer', ({ callerSocketId, answer }) => {
            io.to(callerSocketId).emit('call_accepted', { answer });
        });

        socket.on('ice_candidate', ({ targetSocketId, targetUuid, candidate }) => {
            const resolvedSocketId = resolveTargetSocket(targetSocketId, targetUuid);
            if (resolvedSocketId) {
                io.to(resolvedSocketId).emit('ice_candidate', { candidate });
            }
        });

        socket.on('call_reject', ({ callerSocketId }) => {
            clearActiveCall(socket.id);
            io.to(callerSocketId).emit('call_rejected');
        });

        socket.on('call_unavailable', ({ callerSocketId }) => {
            clearActiveCall(socket.id);
            io.to(callerSocketId).emit('call_unavailable');
        });

        socket.on('call_end', ({ targetSocketId, targetUuid }) => {
            clearActiveCall(socket.id);
            const resolvedSocketId = resolveTargetSocket(targetSocketId, targetUuid);
            if (resolvedSocketId) {
                io.to(resolvedSocketId).emit('call_ended');
            }
        });

        socket.on('disconnect', () => {
            console.log(`[-] Socket disconnected: ${socket.id}`);
            const partnerId = getActiveCall(socket.id);
            if (partnerId) {
                io.to(partnerId).emit('call_ended');
                clearActiveCall(socket.id);
            }

            const user = getUserBySocket(socket.id);
            if (user) {
                removeUserBySocket(socket.id);
                io.emit('online_users', getOnlineUsersList());
            }
        });
    });
};