const crypto = require('crypto');

// Uses Maps for O(1) performance and clean contract boundaries
// Key: uuid -> Value: { uuid, username, tag, socketId, activeRooms: Set<string>, currentViewingRoom, avatarColor }
const connectedUsers = new Map();
// Key: socketId -> Value: uuid (reverse lookup map)
const socketToUuid = new Map();

// Tracks WebRTC active calls: socketId -> partnerSocketId
const activeCalls = new Map();

const AVATAR_COLORS = [
    '#3B82F6', '#8B5CF6', '#EC4899', '#10B981', '#F59E0B', 
    '#6366F1', '#14B8A6', '#F43F5E', '#06B6D4', '#84CC16'
];

const getDeterministicColor = (uuid) => {
    let hash = 0;
    for (let i = 0; i < uuid.length; i++) {
        hash = (hash << 5) - hash + uuid.charCodeAt(i);
        hash |= 0;
    }
    const index = Math.abs(hash) % AVATAR_COLORS.length;
    return AVATAR_COLORS[index];
};

/**
 * Registers or restores a user session upon connection/reconnection.
 */
const registerUserSession = (socketId, uuidInput, usernameInput, avatarColorInput) => {
    const uuid = (uuidInput && typeof uuidInput === 'string' && uuidInput.trim()) ? uuidInput.trim() : crypto.randomUUID();
    const username = (usernameInput && typeof usernameInput === 'string' && usernameInput.trim()) ? usernameInput.trim() : 'Guest';
    
    // Generate a short 4-character tag (#1A2B) based on UUID end
    const tag = '#' + uuid.substring(uuid.length - 4).toUpperCase();
    const avatarColor = (avatarColorInput && typeof avatarColorInput === 'string' && avatarColorInput.startsWith('#'))
        ? avatarColorInput 
        : getDeterministicColor(uuid);

    const existingUser = connectedUsers.get(uuid);
    if (existingUser) {
        // If reconnecting with a new socketId, clean up old reverse mapping
        if (existingUser.socketId && existingUser.socketId !== socketId) {
            socketToUuid.delete(existingUser.socketId);
        }
        existingUser.socketId = socketId;
        if (username && username !== 'Guest') existingUser.username = username;
        if (avatarColorInput && typeof avatarColorInput === 'string' && avatarColorInput.startsWith('#')) {
            existingUser.avatarColor = avatarColorInput;
        }
        socketToUuid.set(socketId, uuid);
        return existingUser;
    }

    const newUserSession = {
        uuid,
        username,
        tag,
        socketId,
        activeRooms: new Set(['global']),
        currentViewingRoom: 'global',
        avatarColor
    };

    connectedUsers.set(uuid, newUserSession);
    socketToUuid.set(socketId, uuid);
    return newUserSession;
};

/**
 * Legacy support / fallback helper for addUser
 */
const addUser = (socketId, username, roomId) => {
    let uuid = socketToUuid.get(socketId);
    if (!uuid) {
        const session = registerUserSession(socketId, null, username);
        uuid = session.uuid;
    }
    const user = connectedUsers.get(uuid);
    if (user && roomId) {
        user.activeRooms.add(roomId);
        user.currentViewingRoom = roomId;
    }
    return user;
};

const removeUserBySocket = (socketId) => {
    const uuid = socketToUuid.get(socketId);
    if (uuid) {
        connectedUsers.delete(uuid);
        socketToUuid.delete(socketId);
    }
    clearActiveCall(socketId);
};

const removeUser = (socketId) => removeUserBySocket(socketId);

const getUserBySocket = (socketId) => {
    const uuid = socketToUuid.get(socketId);
    if (!uuid) return undefined;
    const user = connectedUsers.get(uuid);
    if (!user) return undefined;
    return {
        ...user,
        roomId: user.currentViewingRoom || 'global',
        activeRoomsList: Array.from(user.activeRooms)
    };
};

const getUser = (socketId) => getUserBySocket(socketId);
const getUserByUuid = (uuid) => connectedUsers.get(uuid);

const getUsersInRoom = (roomId) => {
    return Array.from(connectedUsers.values())
        .filter(user => user.activeRooms.has(roomId) || user.currentViewingRoom === roomId)
        .map(user => ({
            username: user.username,
            socketId: user.socketId,
            uuid: user.uuid,
            tag: user.tag,
            avatarColor: user.avatarColor
        }));
};

const getOnlineUsersList = () => {
    return Array.from(connectedUsers.values()).map(user => ({
        uuid: user.uuid,
        username: user.username,
        tag: user.tag,
        socketId: user.socketId,
        avatarColor: user.avatarColor,
        currentViewingRoom: user.currentViewingRoom
    }));
};

const userJoinRoom = (socketId, roomId) => {
    const user = getUserBySocket(socketId);
    if (user) {
        const session = connectedUsers.get(user.uuid);
        if (session) {
            session.activeRooms.add(roomId);
            session.currentViewingRoom = roomId;
        }
    }
};

const userLeaveRoom = (socketId, roomId) => {
    const user = getUserBySocket(socketId);
    if (user) {
        const session = connectedUsers.get(user.uuid);
        if (session && roomId !== 'global') {
            session.activeRooms.delete(roomId);
            if (session.currentViewingRoom === roomId) {
                session.currentViewingRoom = 'global';
            }
        }
    }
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
    connectedUsers, socketToUuid,
    registerUserSession, addUser, removeUser, removeUserBySocket, 
    getUser, getUserBySocket, getUserByUuid, 
    getUsersInRoom, getOnlineUsersList, userJoinRoom, userLeaveRoom,
    activeCalls, setActiveCall, clearActiveCall, getActiveCall, isInCall
};