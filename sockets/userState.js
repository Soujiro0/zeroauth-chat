// Uses a highly efficient Map to track socket IDs to { username, roomId }
const connectedUsers = new Map();
const activeCalls = new Map(); // Tracks socketId -> partnerSocketId

const addUser = (socketId, username, roomId) => connectedUsers.set(socketId, { username: username || 'guest', roomId: roomId || 'global' });
const removeUser = (socketId) => connectedUsers.delete(socketId);
const getUser = (socketId) => connectedUsers.get(socketId);
const getUsersInRoom = (roomId) => {
    return Array.from(connectedUsers.entries())
        .filter(([_, user]) => user.roomId === roomId)
        .map(([id, user]) => ({ username: user.username, socketId: id }));
};

const setActiveCall = (socketId, partnerSocketId) => {
    activeCalls.set(socketId, partnerSocketId);
    activeCalls.set(partnerSocketId, socketId);
};
const clearActiveCall = (socketId) => {
    const partnerId = activeCalls.get(socketId);
    if (partnerId) {
        activeCalls.delete(partnerId);
    }
    activeCalls.delete(socketId);
};
const getActiveCall = (socketId) => activeCalls.get(socketId);
const isInCall = (socketId) => activeCalls.has(socketId);

module.exports = { 
    connectedUsers, addUser, removeUser, getUser, getUsersInRoom,
    activeCalls, setActiveCall, clearActiveCall, getActiveCall, isInCall
};