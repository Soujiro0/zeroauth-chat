import { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../contexts/SocketContext';
import { useUser } from '../contexts/UserContext';
import { ChatLayout } from '../components/layouts/ChatLayout';
import { MessageList } from '../components/chat/MessageList';
import { MessageInput } from '../components/chat/MessageInput';

export const ChatPage = () => {
    const { socket, isConnected } = useSocket();
    const { username, uuid, tag, avatarColor } = useUser();
    const { roomId } = useParams();
    const navigate = useNavigate();

    // Prevent access if no identity is initialized
    useEffect(() => {
        if (!username && !uuid) {
            navigate('/');
        }
    }, [username, uuid, navigate]);
    
    // Core State
    const [messages, setMessages] = useState([]);
    const [activeUsers, setActiveUsers] = useState([]);
    const [typingUsers, setTypingUsers] = useState([]);
    const [pendingUploads, setPendingUploads] = useState([]);
    const [unreadCounts, setUnreadCounts] = useState({});
    
    // History State
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);
    const [allHistoryLoaded, setAllHistoryLoaded] = useState(false);

    // Compute Target Peer for DMs
    const targetPeer = useMemo(() => {
        if (!roomId || !roomId.startsWith('dm_')) return null;
        const parts = roomId.substring(3).split('_');
        if (parts.length < 2) return null;
        
        const targetUuid = parts[0] === uuid ? parts[1] : parts[0];
        const onlinePeer = activeUsers.find(u => u.uuid === targetUuid);
        if (onlinePeer) return onlinePeer;

        return {
            uuid: targetUuid,
            username: 'Peer Contact',
            tag: '#' + targetUuid.substring(targetUuid.length - 4).toUpperCase(),
            avatarColor: '#0084FF'
        };
    }, [roomId, uuid, activeUsers]);

    // Global socket listeners (Always active regardless of active room)
    useEffect(() => {
        if (!socket || !isConnected || (!username && !uuid)) return;

        const onOnlineUsers = (users) => setActiveUsers(users);
        const onGlobalChatMessage = (msg) => {
            const targetRoom = msg.roomId || 'global';
            if (targetRoom !== roomId && !(roomId === undefined && targetRoom === 'global')) {
                setUnreadCounts(prev => ({
                    ...prev,
                    [targetRoom]: (prev[targetRoom] || 0) + 1
                }));
            }
        };

        socket.on('online_users', onOnlineUsers);
        socket.on('chat_message', onGlobalChatMessage);

        return () => {
            socket.off('online_users', onOnlineUsers);
            socket.off('chat_message', onGlobalChatMessage);
        };
    }, [socket, isConnected, username, uuid, roomId]);

    // Room-scoped socket listeners and history fetching
    useEffect(() => {
        if (!socket || !roomId || !isConnected || (!username && !uuid)) return;

        // Reset history state for room switch
        setIsLoadingHistory(true);
        setAllHistoryLoaded(false);
        setMessages([]);

        // Clear unread badge for the room we are entering
        setUnreadCounts(prev => ({ ...prev, [roomId]: 0 }));

        // Join room and request scoped history
        socket.emit('join_room', { username: username || 'Guest', roomId, uuid });
        socket.emit('request_history', { roomId, beforeId: null });

        const onRoomUsers = (users) => { /* Optional scoped room presence */ };
        
        const onHistoryResponse = (data) => {
            const { messages: historyMessages, isOlder, roomId: responseRoomId } = data;
            if (responseRoomId && responseRoomId !== roomId) return;

            setIsLoadingHistory(false);
            
            if (historyMessages.length === 0) {
                if (isOlder) setAllHistoryLoaded(true);
                return;
            }

            if (!isOlder) {
                setMessages(historyMessages);
            } else {
                setMessages(prev => [...historyMessages, ...prev]);
            }
        };

        const onChatMessage = (msg) => {
            const targetRoom = msg.roomId || 'global';
            if (targetRoom === roomId) {
                setMessages(prev => [...prev, msg]);
                setTypingUsers(prev => prev.filter(u => u !== msg.username));
            }
        };

        const onUserTyping = (user) => setTypingUsers(prev => prev.includes(user) ? prev : [...prev, user]);
        const onUserStoppedTyping = (user) => setTypingUsers(prev => prev.filter(u => u !== user));

        const onNewReaction = ({ message_id, username: rUsername, emoji, roomId: rId }) => {
            if (rId && rId !== roomId) return;
            setMessages(prev => prev.map(msg => {
                if (msg.id !== message_id) return msg;
                const newReactions = msg.reactions.filter(r => r.username !== rUsername);
                newReactions.push({ username: rUsername, emoji });
                return { ...msg, reactions: newReactions };
            }));
        };

        const onReactionRemoved = ({ message_id, username: rUsername, roomId: rId }) => {
            if (rId && rId !== roomId) return;
            setMessages(prev => prev.map(msg => {
                if (msg.id !== message_id) return msg;
                return { ...msg, reactions: msg.reactions.filter(r => r.username !== rUsername) };
            }));
        };

        socket.on('room_users', onRoomUsers);
        socket.on('history_response', onHistoryResponse);
        socket.on('chat_message', onChatMessage);
        socket.on('user_typing', onUserTyping);
        socket.on('user_stopped_typing', onUserStoppedTyping);
        socket.on('new_reaction', onNewReaction);
        socket.on('reaction_removed', onReactionRemoved);

        return () => {
            socket.off('room_users', onRoomUsers);
            socket.off('history_response', onHistoryResponse);
            socket.off('chat_message', onChatMessage);
            socket.off('user_typing', onUserTyping);
            socket.off('user_stopped_typing', onUserStoppedTyping);
            socket.off('new_reaction', onNewReaction);
            socket.off('reaction_removed', onReactionRemoved);
        };
    }, [socket, roomId, username, uuid, isConnected]);

    const handleRequestHistory = useCallback((oldestId) => {
        if (!roomId) return;
        setIsLoadingHistory(true);
        socket.emit('request_history', { roomId, beforeId: oldestId });
    }, [socket, roomId]);

    const handleToggleReaction = useCallback((msgId, emoji, didIReactAlready) => {
        if (!roomId) return;
        if (didIReactAlready) {
            socket.emit('remove_reaction', { message_id: msgId, username, roomId });
        } else {
            socket.emit('message_reaction', { message_id: msgId, username, emoji, roomId });
        }
    }, [socket, username, roomId]);

    return (
        <ChatLayout 
            activeUsers={activeUsers} 
            targetPeer={targetPeer} 
            unreadCounts={unreadCounts}
        >
            {roomId ? (
                <>
                    <MessageList 
                        messages={messages} 
                        pendingUploads={pendingUploads}
                        isLoadingHistory={isLoadingHistory}
                        allHistoryLoaded={allHistoryLoaded}
                        onRequestHistory={handleRequestHistory}
                        typingUsers={typingUsers}
                        onToggleReaction={handleToggleReaction}
                    />
                    <MessageInput setPendingUploads={setPendingUploads} roomId={roomId} />
                </>
            ) : null}
        </ChatLayout>
    );
};