import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ChatPage } from '../pages/ChatPage';
import { LobbyPage } from '../pages/LobbyPage';

export const AppRouter = () => {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<LobbyPage />} />
                <Route path="/chat" element={<ChatPage />} />
                <Route path="/chat/:roomId" element={<ChatPage />} />
            </Routes>
        </BrowserRouter>
    );
};