import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../contexts/SocketContext';
import { useUser } from '../contexts/UserContext';
import { ChatLayout } from '../components/layouts/ChatLayout';
import { MessageList } from '../components/chat/MessageList';
import { MessageInput } from '../components/chat/MessageInput';

export const ChatPage = () => {
    const { socket, isConnected } = useSocket();
    const { username } = useUser();
    const { roomId } = useParams();
    const navigate = useNavigate();

    // Prevent access if no username is set
    useEffect(() => {
        if (!username) {
            navigate('/');
        }
    }, [username, navigate]);
    
    // Core State
    const [messages, setMessages] = useState([]);
    const [activeUsers, setActiveUsers] = useState([]);
    const [typingUsers, setTypingUsers] = useState([]);
    const [pendingUploads, setPendingUploads] = useState([]);
    
    // History State
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);
    const [allHistoryLoaded, setAllHistoryLoaded] = useState(false);

    useEffect(() => {
        if (!socket || !roomId || !isConnected || !username) return;

        // Initial setup
        socket.emit('join_room', { username, roomId });
        socket.emit('request_history', { roomId, beforeId: null });

        // Listeners
        const onOnlineUsers = (users) => setActiveUsers(users);
        
        const onHistoryResponse = (data) => {
            const { messages: historyMessages, isOlder } = data;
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
            setMessages(prev => [...prev, msg]);
            setTypingUsers(prev => prev.filter(u => u !== msg.username)); // Failsafe remove typing
        };

        const onUserTyping = (user) => setTypingUsers(prev => prev.includes(user) ? prev : [...prev, user]);
        const onUserStoppedTyping = (user) => setTypingUsers(prev => prev.filter(u => u !== user));

        // Reaction listeners
        const onNewReaction = ({ message_id, username: rUsername, emoji }) => {
            setMessages(prev => prev.map(msg => {
                if (msg.id !== message_id) return msg;
                const newReactions = msg.reactions.filter(r => r.username !== rUsername);
                newReactions.push({ username: rUsername, emoji });
                return { ...msg, reactions: newReactions };
            }));
        };

        const onReactionRemoved = ({ message_id, username: rUsername }) => {
            setMessages(prev => prev.map(msg => {
                if (msg.id !== message_id) return msg;
                return { ...msg, reactions: msg.reactions.filter(r => r.username !== rUsername) };
            }));
        };

        // Attach
        socket.on('online_users', onOnlineUsers);
        socket.on('history_response', onHistoryResponse);
        socket.on('chat_message', onChatMessage);
        socket.on('user_typing', onUserTyping);
        socket.on('user_stopped_typing', onUserStoppedTyping);
        socket.on('new_reaction', onNewReaction);
        socket.on('reaction_removed', onReactionRemoved);

        return () => {
            socket.off('online_users', onOnlineUsers);
            socket.off('history_response', onHistoryResponse);
            socket.off('chat_message', onChatMessage);
            socket.off('user_typing', onUserTyping);
            socket.off('user_stopped_typing', onUserStoppedTyping);
            socket.off('new_reaction', onNewReaction);
            socket.off('reaction_removed', onReactionRemoved);
        };
    }, [socket, roomId, username, isConnected]);

    // Actions passed down to components
    const handleRequestHistory = useCallback((oldestId) => {
        setIsLoadingHistory(true);
        socket.emit('request_history', { roomId, beforeId: oldestId });
    }, [socket, roomId]);

    const handleToggleReaction = useCallback((msgId, emoji, didIReactAlready) => {
        if (didIReactAlready) {
            socket.emit('remove_reaction', { message_id: msgId, username, roomId });
        } else {
            socket.emit('message_reaction', { message_id: msgId, username, emoji, roomId });
        }
    }, [socket, username, roomId]);

    return (
        <ChatLayout activeUsers={activeUsers}>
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
        </ChatLayout>
    );
};