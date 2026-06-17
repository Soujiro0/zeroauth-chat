// Uses a highly efficient Map to track socket IDs to { username, roomId }
const connectedUsers = new Map();

const addUser = (socketId, username, roomId) => connectedUsers.set(socketId, { username: username || 'guest', roomId: roomId || 'global' });
const removeUser = (socketId) => connectedUsers.delete(socketId);
const getUser = (socketId) => connectedUsers.get(socketId);
const getUsersInRoom = (roomId) => {
    const usersInRoom = Array.from(connectedUsers.values())
        .filter(user => user.roomId === roomId)
        .map(user => user.username);
    return [...new Set(usersInRoom)];
};

module.exports = { connectedUsers, addUser, removeUser, getUser, getUsersInRoom };