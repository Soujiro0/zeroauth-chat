import { createContext, useContext, useState, useEffect } from 'react';
import { socket } from '../services/socket';

const UserContext = createContext();

export const useUser = () => useContext(UserContext);

export const UserProvider = ({ children }) => {
    const [username, setUsernameState] = useState(() => {
        return localStorage.getItem('chat_username') || 'guest';
    });

    const setUsername = (newName) => {
        const name = newName.trim() || 'guest';
        setUsernameState(name);
        localStorage.setItem('chat_username', name);
    };

    return (
        <UserContext.Provider value={{ username, setUsername }}>
            {children}
        </UserContext.Provider>
    );
};