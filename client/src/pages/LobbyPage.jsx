import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../contexts/UserContext';
import { MessageSquare, LogIn } from 'lucide-react';

export const LobbyPage = () => {
    const { username, setUsername } = useUser();
    const [localUsername, setLocalUsername] = useState(username !== 'guest' ? username : '');
    const [roomId, setRoomId] = useState('global');
    const navigate = useNavigate();

    useEffect(() => {
        // Just in case they had a valid username cached
        if (username !== 'guest') setLocalUsername(username);
    }, [username]);

    const handleJoin = (e) => {
        e.preventDefault();
        if (!localUsername.trim()) return;

        setUsername(localUsername.trim());
        const room = roomId.trim() || 'global';
        
        navigate(`/chat/${room}`);
    };

    return (
        <div className="w-full min-h-screen bg-gray-50 flex flex-col justify-center items-center p-4">
            <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 animate-pop-in">
                <div className="flex flex-col items-center mb-8">
                    <div className="w-16 h-16 bg-messenger/10 rounded-full flex items-center justify-center mb-4">
                        <MessageSquare className="w-8 h-8 text-messenger" />
                    </div>
                    <h1 className="text-2xl font-bold text-gray-900">Welcome to Chat</h1>
                    <p className="text-gray-500 text-sm mt-2 text-center">Enter your name and choose a room to join.</p>
                </div>

                <form onSubmit={handleJoin} className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Username</label>
                        <input
                            type="text"
                            required
                            value={localUsername}
                            onChange={(e) => setLocalUsername(e.target.value)}
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-messenger/20 focus:border-messenger transition-colors"
                            placeholder="John Doe"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Room ID</label>
                        <input
                            type="text"
                            value={roomId}
                            onChange={(e) => setRoomId(e.target.value)}
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-messenger/20 focus:border-messenger transition-colors"
                            placeholder="global"
                        />
                        <p className="text-xs text-gray-400 mt-1.5">Leave as "global" to join the main room, or type any word to create a private room.</p>
                    </div>

                    <button
                        type="submit"
                        disabled={!localUsername.trim()}
                        className="w-full py-3.5 bg-messenger hover:bg-blue-600 disabled:bg-blue-300 text-white rounded-xl font-medium shadow-md transition-all flex items-center justify-center gap-2"
                    >
                        <LogIn className="w-5 h-5" />
                        Join Room
                    </button>
                </form>
            </div>
        </div>
    );
};
