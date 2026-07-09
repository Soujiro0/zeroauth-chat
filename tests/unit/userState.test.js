const { 
    connectedUsers, socketToUuid,
    registerUserSession, getUserBySocket, removeUserBySocket, 
    getOnlineUsersList, userJoinRoom, userLeaveRoom,
    setActiveCall, clearActiveCall, getActiveCall, isInCall
} = require('../../sockets/userState');

describe('Unit Test: sockets/userState.js', () => {
    beforeEach(() => {
        connectedUsers.clear();
        socketToUuid.clear();
    });

    test('should register a new user session with custom or auto-generated UUID and deterministic tag', () => {
        const session = registerUserSession('socket-1', 'test-uuid-1234', 'Alex', '#0084FF');
        
        expect(session.uuid).toBe('test-uuid-1234');
        expect(session.username).toBe('Alex');
        expect(session.tag).toBe('#1234');
        expect(session.socketId).toBe('socket-1');
        expect(session.avatarColor).toBe('#0084FF');
        expect(connectedUsers.has('test-uuid-1234')).toBe(true);
        expect(socketToUuid.get('socket-1')).toBe('test-uuid-1234');
    });

    test('should restore existing session when user reconnects with new socketId', () => {
        registerUserSession('old-socket', 'test-uuid', 'Alice', '#10B981');
        expect(socketToUuid.get('old-socket')).toBe('test-uuid');

        const reconnectedSession = registerUserSession('new-socket', 'test-uuid', 'Alice Reconnected', '#3B82F6');
        
        expect(reconnectedSession.socketId).toBe('new-socket');
        expect(reconnectedSession.username).toBe('Alice Reconnected');
        expect(reconnectedSession.avatarColor).toBe('#3B82F6');
        expect(socketToUuid.has('old-socket')).toBe(false);
        expect(socketToUuid.get('new-socket')).toBe('test-uuid');
    });

    test('should join and leave rooms correctly and track currentViewingRoom', () => {
        registerUserSession('socket-1', 'uuid-1', 'Bob');
        
        userJoinRoom('socket-1', 'tech-room');
        const userAfterJoin = getUserBySocket('socket-1');
        expect(userAfterJoin.activeRooms.has('tech-room')).toBe(true);
        expect(userAfterJoin.roomId).toBe('tech-room');

        userLeaveRoom('socket-1', 'tech-room');
        const userAfterLeave = getUserBySocket('socket-1');
        expect(userAfterLeave.activeRooms.has('tech-room')).toBe(false);
        expect(userAfterLeave.roomId).toBe('global');
    });

    test('should remove user and clean up active calls on disconnect', () => {
        registerUserSession('socket-1', 'uuid-1', 'Charlie');
        setActiveCall('socket-1', 'socket-2');
        
        expect(isInCall('socket-1')).toBe(true);
        expect(getActiveCall('socket-1')).toBe('socket-2');

        removeUserBySocket('socket-1');
        expect(getUserBySocket('socket-1')).toBeUndefined();
        expect(isInCall('socket-1')).toBe(false);
    });

    test('should return formatted online users list', () => {
        registerUserSession('socket-1', 'uuid-1', 'User 1');
        registerUserSession('socket-2', 'uuid-2', 'User 2');

        const list = getOnlineUsersList();
        expect(list).toHaveLength(2);
        expect(list.map(u => u.username)).toContain('User 1');
        expect(list.map(u => u.username)).toContain('User 2');
    });
});
