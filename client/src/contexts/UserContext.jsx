import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { socket } from '../services/socket';

const UserContext = createContext();

export const useUser = () => useContext(UserContext);

export const UserProvider = ({ children }) => {
    const [username, setUsernameState] = useState(() => {
        return localStorage.getItem('chat_username') || '';
    });
    const [uuid, setUuidState] = useState(() => {
        return localStorage.getItem('chat_uuid') || null;
    });
    const [tag, setTagState] = useState(() => {
        return localStorage.getItem('chat_tag') || '';
    });
    const [avatarColor, setAvatarColorState] = useState(() => {
        return localStorage.getItem('chat_color') || '#3B82F6';
    });
    const [isRegistered, setIsRegistered] = useState(false);

    const setUsername = useCallback((newName) => {
        const name = newName.trim();
        setUsernameState(name);
        if (name) {
            localStorage.setItem('chat_username', name);
        } else {
            localStorage.removeItem('chat_username');
        }
        // Re-register with server when username changes
        if (socket && socket.connected && name) {
            socket.emit('register_session', { uuid, username: name, avatarColor });
        }
    }, [uuid, avatarColor]);

    const setAvatarColor = useCallback((newColor) => {
        if (!newColor) return;
        setAvatarColorState(newColor);
        localStorage.setItem('chat_color', newColor);
        if (socket && socket.connected && (username || uuid)) {
            socket.emit('register_session', { uuid, username: username || 'Guest', avatarColor: newColor });
        }
    }, [uuid, username]);

    useEffect(() => {
        if (!socket) return;

        const register = () => {
            if (username || uuid) {
                socket.emit('register_session', { uuid, username: username || 'Guest', avatarColor });
            }
        };

        const onSessionRegistered = (data) => {
            setUuidState(data.uuid);
            setTagState(data.tag);
            setAvatarColorState(data.avatarColor);
            setIsRegistered(true);

            localStorage.setItem('chat_uuid', data.uuid);
            localStorage.setItem('chat_tag', data.tag);
            localStorage.setItem('chat_color', data.avatarColor);
            if (data.username && data.username !== 'Guest' && !username) {
                setUsernameState(data.username);
                localStorage.setItem('chat_username', data.username);
            }
        };

        socket.on('connect', register);
        socket.on('session_registered', onSessionRegistered);

        // If socket is already connected when component mounts and we have identity
        if (socket.connected && (username || uuid)) {
            register();
        }

        return () => {
            socket.off('connect', register);
            socket.off('session_registered', onSessionRegistered);
        };
    }, [username, uuid, avatarColor]);

    return (
        <UserContext.Provider value={{
            username,
            setUsername,
            uuid,
            tag,
            avatarColor,
            setAvatarColor,
            isRegistered
        }}>
            {children}
        </UserContext.Provider>
    );
};