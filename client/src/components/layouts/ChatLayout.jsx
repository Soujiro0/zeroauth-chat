import React, { useState } from 'react';
import { useUser } from '../../contexts/UserContext';
import { Avatar } from '../ui/Avatar';
import { Search, X, Menu, Globe2, User, Phone } from 'lucide-react';
import { useCall } from '../../contexts/CallContext';

export const ChatLayout = ({ activeUsers, children }) => {
    const { username, setUsername } = useUser();
    const { startCall } = useCall();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

    return (
        // Added h-full and overflow-hidden to lock the outer shell
        <div className="w-full h-full flex relative overflow-hidden bg-white">
            
            {isSidebarOpen && (
                <div className="fixed inset-0 bg-black/40 z-40 md:hidden" onClick={toggleSidebar} />
            )}

            {/* Added h-full to explicitly lock sidebar height */}
            <aside className={`fixed inset-y-0 left-0 z-50 w-[280px] md:w-80 bg-white border-r border-gray-200 flex flex-col h-full transform transition-transform duration-300 ease-in-out shrink-0 shadow-2xl md:shadow-none md:relative ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
                <div className="h-16 flex items-center justify-between px-4 pt-2 border-b md:border-none border-gray-100 shrink-0">
                    <h2 className="text-2xl font-bold">Chats</h2>
                    <button onClick={toggleSidebar} className="md:hidden p-2 text-gray-500 hover:bg-gray-100 rounded-full">
                        <X className="w-6 h-6" />
                    </button>
                </div>
                
                <div className="px-4 py-2 shrink-0">
                    <div className="bg-gray-100 rounded-full flex items-center px-3 py-2">
                        <Search className="w-4 h-4 text-gray-500 mr-2 shrink-0" />
                        <input type="text" placeholder="Search Messenger" className="bg-transparent outline-none text-sm w-full" />
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto mt-2 pb-4">
                    {activeUsers.map(user => (
                        <div key={user.socketId} className="flex items-center gap-3 p-3 hover:bg-gray-50 transition-colors px-4 group">
                            <Avatar name={user.username} active={true} />
                            <div className="flex-1 min-w-0 cursor-pointer">
                                <h4 className="font-semibold text-gray-900 truncate text-sm md:text-base">{user.username} {user.username === username ? '(You)' : ''}</h4>
                                <p className="text-[11px] md:text-xs text-gray-500 truncate">Active now</p>
                            </div>
                            {user.username !== username && (
                                <button 
                                    onClick={() => startCall(user)}
                                    className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-green-200 shrink-0"
                                    title={`Call ${user.username}`}
                                >
                                    <Phone className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            </aside>

            {/* Main Content Area - Locked to h-full */}
            <main className="flex-1 flex flex-col bg-white relative min-w-0 h-full overflow-hidden">
                <header className="h-16 border-b border-gray-100 flex items-center justify-between px-3 sm:px-6 shadow-sm z-10 shrink-0 bg-white">
                    <div className="flex items-center gap-2 sm:gap-3 overflow-hidden">
                        <button onClick={toggleSidebar} className="md:hidden p-2 -ml-1 text-messenger hover:bg-gray-50 rounded-full shrink-0">
                            <Menu className="w-6 h-6" />
                        </button>
                        <div className="relative shrink-0">
                            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-messenger/10 flex items-center justify-center text-messenger font-bold shadow-sm">
                                <Globe2 className="w-5 h-5" />
                            </div>
                            <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                        </div>
                        <div className="min-w-0">
                            <h3 className="font-bold text-gray-900 text-sm sm:text-base leading-tight truncate">Global Node</h3>
                            <p className="text-[10px] sm:text-xs text-green-600 font-medium tracking-wide truncate">Active Now</p>
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-1 sm:gap-2 bg-gray-50 rounded-full p-1 border border-gray-200 focus-within:border-messenger focus-within:ring-1 focus-within:ring-messenger transition-all shrink-0">
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gray-200 flex items-center justify-center shrink-0">
                            <User className="w-3 h-3 sm:w-4 sm:h-4 text-gray-600" />
                        </div>
                        <input 
                            type="text" 
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="Set Name..." 
                            className="bg-transparent outline-none text-xs sm:text-sm w-20 sm:w-28 font-medium text-gray-700 placeholder-gray-400" 
                        />
                    </div>
                </header>

                {children}
            </main>
        </div>
    );
};