import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useUser } from '../../contexts/UserContext';
import { useCall } from '../../contexts/CallContext';
import { 
    Search, X, Menu, Globe2, Phone, Hash, Users, Plus, 
    MessageCircle, Circle, MessageSquare 
} from 'lucide-react';

export const ChatLayout = ({ activeUsers = [], targetPeer = null, unreadCounts = {}, children }) => {
    const { username, setUsername, tag, avatarColor, uuid } = useUser();
    const { startCall } = useCall();
    const { roomId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
        return !roomId || location.pathname === '/chat' || Boolean(location.state?.openSidebar);
    });
    const [activeTab, setActiveTab] = useState('rooms'); // 'rooms' | 'users'
    const [searchQuery, setSearchQuery] = useState('');
    const [newRoomInput, setNewRoomInput] = useState('');
    const [customRooms, setCustomRooms] = useState(['global', 'tech', 'gaming', 'random']);

    useEffect(() => {
        if (!roomId || location.pathname === '/chat' || location.state?.openSidebar) {
            setIsSidebarOpen(true);
        }
    }, [location.pathname, location.state, roomId]);

    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

    // Filter active users by search query
    const filteredUsers = activeUsers.filter(user => {
        if (user.uuid === uuid) return false;
        const nameMatch = (user.username || '').toLowerCase().includes(searchQuery.toLowerCase());
        const tagMatch = (user.tag || '').toLowerCase().includes(searchQuery.toLowerCase());
        return nameMatch || tagMatch;
    });

    const handleRoomSelect = (room) => {
        navigate(`/chat/${room}`);
        setIsSidebarOpen(false);
    };

    const handleUserSelect = (targetUser) => {
        if (!uuid || !targetUser.uuid) return;
        const dmRoomId = 'dm_' + [uuid, targetUser.uuid].sort().join('_');
        navigate(`/chat/${dmRoomId}`);
        setIsSidebarOpen(false);
    };

    const handleAddRoom = (e) => {
        e.preventDefault();
        const roomName = newRoomInput.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
        if (!roomName) return;
        if (!customRooms.includes(roomName)) {
            setCustomRooms(prev => [...prev, roomName]);
        }
        setNewRoomInput('');
        handleRoomSelect(roomName);
    };

    // Calculate total unread DMs and Rooms for badge indicators on tabs
    const totalUnreadRooms = customRooms.reduce((acc, r) => acc + (unreadCounts[r] || 0), 0);
    const totalUnreadUsers = activeUsers.reduce((acc, u) => {
        if (u.uuid === uuid) return acc;
        const dmRoomId = 'dm_' + [uuid, u.uuid].sort().join('_');
        return acc + (unreadCounts[dmRoomId] || 0);
    }, 0);

    return (
        <div className="w-full h-full sm:h-screen flex relative overflow-hidden bg-white font-sans text-gray-900">
            {/* Mobile Sidebar Backdrop */}
            {isSidebarOpen && (
                <div className="fixed inset-0 bg-black/40 z-40 md:hidden animate-fade-in" onClick={toggleSidebar} />
            )}

            {/* Sidebar Shell: Clean old theme styling, full width on mobile when open */}
            <aside className={`fixed inset-y-0 left-0 z-50 w-full md:w-80 bg-white border-r border-gray-200 flex flex-col h-full transform transition-transform duration-300 ease-in-out shrink-0 shadow-2xl md:shadow-none md:relative ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
                {/* Sidebar Header: Restored to exact old theme */}
                <div className="h-16 flex items-center justify-between px-4 pt-2 border-b md:border-none border-gray-100 shrink-0 bg-white">
                    <h2 className="text-2xl font-bold text-gray-900">Chats</h2>
                    <button onClick={toggleSidebar} className="md:hidden p-2 text-gray-500 hover:bg-gray-100 rounded-full">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Tab Switcher */}
                <div className="px-4 py-2 shrink-0 border-b border-gray-100 bg-white">
                    <div className="grid grid-cols-2 gap-1 p-1 bg-gray-100 rounded-full">
                        <button
                            onClick={() => setActiveTab('rooms')}
                            className={`flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-full text-xs sm:text-sm font-bold transition-all relative ${activeTab === 'rooms' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
                        >
                            <Hash className="w-4 h-4 text-messenger" />
                            <span>Rooms</span>
                            {totalUnreadRooms > 0 && (
                                <span className="w-4 h-4 bg-messenger text-white rounded-full text-[10px] flex items-center justify-center font-bold ml-1">
                                    {totalUnreadRooms > 9 ? '9+' : totalUnreadRooms}
                                </span>
                            )}
                        </button>
                        <button
                            onClick={() => setActiveTab('users')}
                            className={`flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-full text-xs sm:text-sm font-bold transition-all relative ${activeTab === 'users' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
                        >
                            <Users className="w-4 h-4 text-green-600" />
                            <span>Online ({activeUsers.length})</span>
                            {totalUnreadUsers > 0 && (
                                <span className="w-4 h-4 bg-red-500 text-white rounded-full text-[10px] flex items-center justify-center font-bold ml-1">
                                    {totalUnreadUsers > 9 ? '9+' : totalUnreadUsers}
                                </span>
                            )}
                        </button>
                    </div>
                </div>

                {/* Search / Filter bar (for Online Users) */}
                {activeTab === 'users' && (
                    <div className="px-4 py-2 shrink-0 border-b border-gray-100">
                        <div className="bg-gray-100 rounded-full flex items-center px-3 py-1.5 border border-gray-200/60 focus-within:border-messenger focus-within:bg-white transition-all">
                            <Search className="w-4 h-4 text-gray-500 mr-2 shrink-0" />
                            <input 
                                type="text" 
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search online peers..." 
                                className="bg-transparent outline-none text-xs sm:text-sm w-full text-gray-800 placeholder-gray-400 font-medium" 
                            />
                        </div>
                    </div>
                )}

                {/* Main List Area */}
                <div className="flex-1 overflow-y-auto p-2 space-y-1">
                    {activeTab === 'rooms' ? (
                        <>
                            <div className="px-2 py-1.5 text-[11px] font-bold uppercase tracking-wider text-gray-400 flex items-center justify-between">
                                <span>Group Channels</span>
                                <span className="text-[10px] text-gray-400">{customRooms.length} rooms</span>
                            </div>
                            {customRooms.map(roomName => {
                                const isCurrent = roomId === roomName;
                                const unreadCount = unreadCounts[roomName] || 0;
                                return (
                                    <button
                                        key={roomName}
                                        onClick={() => handleRoomSelect(roomName)}
                                        className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all group text-left ${isCurrent ? 'bg-messenger text-white font-bold shadow-md shadow-messenger/20' : 'hover:bg-gray-100 text-gray-700 font-medium'}`}
                                    >
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isCurrent ? 'bg-white/20 text-white' : 'bg-gray-200/70 text-gray-600 group-hover:bg-messenger/10 group-hover:text-messenger'}`}>
                                                <Hash className="w-4 h-4" />
                                            </div>
                                            <span className="truncate text-sm capitalize">{roomName}</span>
                                        </div>
                                        {unreadCount > 0 && !isCurrent && (
                                            <span className="px-1.5 py-0.5 rounded-full bg-messenger text-white text-[10px] font-bold min-w-[18px] text-center shrink-0 shadow-sm">
                                                {unreadCount}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}

                            {/* Add Custom Room Form */}
                            <form onSubmit={handleAddRoom} className="pt-3 mt-3 border-t border-gray-100 px-1">
                                <div className="flex items-center gap-1.5">
                                    <input
                                        type="text"
                                        value={newRoomInput}
                                        onChange={(e) => setNewRoomInput(e.target.value)}
                                        placeholder="Create or join #room..."
                                        className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus:ring-1 focus:ring-messenger focus:bg-white transition-all text-gray-800 placeholder-gray-400"
                                    />
                                    <button
                                        type="submit"
                                        disabled={!newRoomInput.trim()}
                                        className="p-2 bg-messenger hover:bg-blue-600 disabled:opacity-40 text-white rounded-xl transition-colors shadow-sm shrink-0"
                                        title="Join Room"
                                    >
                                        <Plus className="w-4 h-4" />
                                    </button>
                                </div>
                            </form>
                        </>
                    ) : (
                        <>
                            <div className="px-2 py-1.5 text-[11px] font-bold uppercase tracking-wider text-gray-400 flex items-center justify-between">
                                <span>Connected Peers</span>
                                <span className="text-[10px] text-gray-400">{filteredUsers.length} online</span>
                            </div>
                            {filteredUsers.length === 0 ? (
                                <div className="p-6 text-center text-xs text-gray-400">
                                    No other users online right now. Invite a friend to test!
                                </div>
                            ) : (
                                filteredUsers.map(user => {
                                    const dmRoomId = 'dm_' + [uuid, user.uuid].sort().join('_');
                                    const isCurrent = roomId === dmRoomId;
                                    const unreadCount = unreadCounts[dmRoomId] || 0;
                                    const initials = (user.username || 'U').substring(0, 2).toUpperCase();

                                    return (
                                        <div
                                            key={user.uuid || user.socketId}
                                            onClick={() => handleUserSelect(user)}
                                            className={`flex items-center justify-between p-2.5 rounded-xl transition-all cursor-pointer group ${isCurrent ? 'bg-messenger text-white font-bold shadow-md shadow-messenger/20' : 'hover:bg-gray-100 text-gray-700 font-medium'}`}
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                                <div 
                                                    className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-extrabold shrink-0 shadow-sm relative"
                                                    style={{ backgroundColor: user.avatarColor || '#0084FF' }}
                                                >
                                                    {initials}
                                                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full"></span>
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center gap-1">
                                                        <h4 className={`truncate text-sm font-semibold ${isCurrent ? 'text-white' : 'text-gray-900'}`}>
                                                            {user.username}
                                                        </h4>
                                                        <span className={`text-[10px] font-mono px-1 py-0.2 rounded ${isCurrent ? 'bg-white/20 text-white font-bold' : 'bg-gray-200 text-gray-600 font-semibold'}`}>
                                                            {user.tag}
                                                        </span>
                                                    </div>
                                                    <p className={`text-[11px] truncate flex items-center gap-1 ${isCurrent ? 'text-blue-100' : 'text-gray-400'}`}>
                                                        <Circle className="w-2 h-2 fill-green-500 text-green-500" /> Active now
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-1.5 shrink-0">
                                                {unreadCount > 0 && !isCurrent && (
                                                    <span className="px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-bold min-w-[18px] text-center shadow-sm animate-bounce">
                                                        {unreadCount}
                                                    </span>
                                                )}
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        startCall(user);
                                                    }}
                                                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all shrink-0 ${isCurrent ? 'bg-white/20 hover:bg-white text-white hover:text-messenger' : 'bg-green-100 text-green-600 opacity-0 group-hover:opacity-100 hover:bg-green-600 hover:text-white shadow-sm'}`}
                                                    title={`Call ${user.username}`}
                                                >
                                                    <Phone className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </>
                    )}
                </div>

                {/* Sidebar Footer: My Identity */}
                <div className="p-3 border-t border-gray-100 bg-gray-50 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div 
                            className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-extrabold shrink-0 shadow-sm"
                            style={{ backgroundColor: avatarColor || '#0084FF' }}
                        >
                            {(username || 'Me').substring(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-1">
                                <span className="font-bold text-xs text-gray-900 truncate">{username || 'Guest'}</span>
                                <span className="text-[10px] font-mono bg-gray-200 text-gray-700 px-1 py-0.2 rounded font-semibold">{tag}</span>
                            </div>
                            <span className="text-[10px] text-green-600 font-semibold flex items-center gap-1">
                                <Circle className="w-1.5 h-1.5 fill-green-500 text-green-500" /> Online
                            </span>
                        </div>
                    </div>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 flex flex-col bg-white relative min-w-0 h-full overflow-hidden">
                {/* Chat Header */}
                <header className="h-16 border-b border-gray-100 flex items-center justify-between px-3 sm:px-6 shadow-sm z-10 shrink-0 bg-white">
                    <div className="flex items-center gap-3 overflow-hidden min-w-0">
                        <button onClick={toggleSidebar} className="md:hidden p-2 -ml-1 text-messenger hover:bg-gray-50 rounded-full shrink-0">
                            <Menu className="w-6 h-6" />
                        </button>

                        {!roomId ? (
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-messenger/10 flex items-center justify-center text-messenger font-bold shrink-0">
                                    <MessageSquare className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-gray-900 text-sm sm:text-base leading-tight">Messenger Grid</h3>
                                    <p className="text-xs text-gray-500 font-medium">Select a room or contact</p>
                                </div>
                            </div>
                        ) : roomId.startsWith('dm_') ? (
                            /* DM Header with Target User Details */
                            <div className="flex items-center gap-3 min-w-0">
                                {targetPeer ? (
                                    <>
                                        <div 
                                            className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-extrabold shrink-0 shadow-sm relative"
                                            style={{ backgroundColor: targetPeer.avatarColor || '#0084FF' }}
                                        >
                                            {(targetPeer.username || 'U').substring(0, 2).toUpperCase()}
                                            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full"></span>
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5">
                                                <h3 className="font-extrabold text-gray-900 text-base leading-tight truncate">
                                                    {targetPeer.username}
                                                </h3>
                                                <span className="text-xs font-mono bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded font-bold">
                                                    {targetPeer.tag}
                                                </span>
                                            </div>
                                            <p className="text-xs text-gray-500 font-medium truncate mt-0.5">
                                                Direct Message
                                            </p>
                                        </div>
                                    </>
                                ) : (
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-bold shrink-0">
                                            DM
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-gray-900 text-base leading-tight">Private Direct Message</h3>
                                            <p className="text-xs text-gray-500">Peer or offline contact</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            /* Group Room Header */
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-xl bg-messenger/10 border border-messenger/20 flex items-center justify-center text-messenger font-extrabold shadow-sm shrink-0">
                                    <Hash className="w-5 h-5" />
                                </div>
                                <div className="min-w-0">
                                    <h3 className="font-extrabold text-gray-900 text-base leading-tight truncate capitalize">
                                        {roomId} Channel
                                    </h3>
                                    <p className="text-xs text-gray-500 font-medium truncate flex items-center gap-1 mt-0.5">
                                        <Users className="w-3.5 h-3.5 text-messenger" /> {activeUsers.length} online in grid • Public Room
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                    
                    {/* Header Action Button: Prominent Call Button when in DM */}
                    <div className="flex items-center gap-2 shrink-0">
                        {roomId && roomId.startsWith('dm_') && targetPeer && (
                            <button
                                onClick={() => startCall(targetPeer)}
                                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold text-xs sm:text-sm shadow-sm transition-all flex items-center gap-2 active:scale-95"
                                title={`Start Voice/Video Call with ${targetPeer.username}`}
                            >
                                <Phone className="w-4 h-4 animate-pulse" />
                                <span className="hidden sm:inline">Call Peer</span>
                            </button>
                        )}
                    </div>
                </header>

                {/* Children: MessageList and MessageInput or Welcome State when no room selected */}
                <div className="flex-1 flex flex-col min-h-0 overflow-hidden relative bg-white">
                    {!roomId ? (
                        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center animate-fade-in bg-gray-50">
                            <div className="w-20 h-20 bg-messenger/10 rounded-full flex items-center justify-center mb-4 shadow-sm">
                                <MessageSquare className="w-10 h-10 text-messenger" />
                            </div>
                            <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome to Messenger Grid</h2>
                            <p className="text-gray-500 max-w-sm text-sm sm:text-base leading-relaxed">
                                Select any channel or click on a connected peer from the sidebar to start direct messaging instantly.
                            </p>
                        </div>
                    ) : (
                        children
                    )}
                </div>
            </main>
        </div>
    );
};