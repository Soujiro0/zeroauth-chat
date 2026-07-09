import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../contexts/UserContext';
import { 
    MessageSquare, ArrowRight, ArrowLeft, ShieldCheck, Zap, 
    Users, Check, Info, Lock, Clock, Sparkles 
} from 'lucide-react';

const AVATAR_COLORS = [
    '#0084FF', '#3B82F6', '#8B5CF6', '#EC4899', '#10B981', 
    '#F59E0B', '#6366F1', '#14B8A6', '#F43F5E', '#06B6D4'
];

export const LobbyPage = () => {
    const { username, setUsername, tag, avatarColor, setAvatarColor } = useUser();
    const [step, setStep] = useState(1); // 1: Name, 2: Customize/Preview, 'about': Info
    const [localUsername, setLocalUsername] = useState(username || '');
    const [selectedColor, setSelectedColor] = useState(avatarColor || '#0084FF');
    const navigate = useNavigate();

    useEffect(() => {
        if (username && username !== 'Guest' && username !== 'guest') {
            setLocalUsername(username);
        }
    }, [username]);

    useEffect(() => {
        if (avatarColor) {
            setSelectedColor(avatarColor);
        }
    }, [avatarColor]);

    const handleStep1Submit = (e) => {
        e.preventDefault();
        if (!localUsername.trim()) return;
        setStep(2);
    };

    const handleFinalJoin = (e) => {
        e.preventDefault();
        if (!localUsername.trim()) return;

        setUsername(localUsername.trim());
        if (setAvatarColor) {
            setAvatarColor(selectedColor);
        }
        navigate('/chat', { state: { openSidebar: true } });
    };

    const initials = (localUsername.trim() || 'GU').substring(0, 2).toUpperCase();
    const displayTag = tag || '#NEW';

    return (
        <div className="w-full min-h-screen bg-gray-50 flex flex-col justify-between items-center p-4 sm:p-6 font-sans text-gray-900">
            {/* Top Navigation Bar */}
            <header className="w-full max-w-4xl flex items-center justify-between py-2 px-4">
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-messenger rounded-xl flex items-center justify-center text-white shadow-sm">
                        <MessageSquare className="w-4 h-4" />
                    </div>
                    <span className="font-extrabold text-base tracking-tight text-gray-900">Antigravity Chat</span>
                </div>

                {step !== 'about' ? (
                    <button
                        onClick={() => setStep('about')}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-white border border-gray-200 text-gray-600 hover:text-messenger hover:border-messenger/40 shadow-sm transition-all"
                    >
                        <Info className="w-3.5 h-3.5 text-messenger" />
                        <span>How it works</span>
                    </button>
                ) : (
                    <button
                        onClick={() => setStep(1)}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-white border border-gray-200 text-gray-700 hover:text-gray-900 shadow-sm transition-all"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Back to Setup</span>
                    </button>
                )}
            </header>

            {/* Central Card Container */}
            <main className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-gray-100 p-6 sm:p-8 my-auto transition-all animate-pop-in">
                {step === 'about' && (
                    <div className="space-y-6">
                        <div className="text-center">
                            <div className="w-12 h-12 bg-messenger/10 text-messenger rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-sm">
                                <ShieldCheck className="w-6 h-6" />
                            </div>
                            <h2 className="text-xl font-extrabold text-gray-900">Zero-Registration Architecture</h2>
                            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                                Instant, private, and session-bound messaging designed for zero friction.
                            </p>
                        </div>

                        <div className="space-y-3 pt-2">
                            <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-100 flex gap-3.5 items-start">
                                <div className="p-2 rounded-xl bg-blue-100 text-messenger shrink-0 mt-0.5">
                                    <Lock className="w-4 h-4" />
                                </div>
                                <div>
                                    <h4 className="text-xs font-bold text-gray-900">Ephemeral Device Identity</h4>
                                    <p className="text-[11px] text-gray-500 mt-0.5 leading-normal">
                                        Your identity (`{displayTag}`) is anchored to a unique UUID in browser storage (`localStorage`). No passwords, no emails, and zero data tracking.
                                    </p>
                                </div>
                            </div>

                            <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-100 flex gap-3.5 items-start">
                                <div className="p-2 rounded-xl bg-amber-100 text-amber-600 shrink-0 mt-0.5">
                                    <Zap className="w-4 h-4" />
                                </div>
                                <div>
                                    <h4 className="text-xs font-bold text-gray-900">Instant Peers & Channels</h4>
                                    <p className="text-[11px] text-gray-500 mt-0.5 leading-normal">
                                        Join open group rooms or click any online peer from the grid to launch instant 1-on-1 direct messaging and WebRTC calls without friend requests.
                                    </p>
                                </div>
                            </div>

                            <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-100 flex gap-3.5 items-start">
                                <div className="p-2 rounded-xl bg-green-100 text-green-600 shrink-0 mt-0.5">
                                    <Clock className="w-4 h-4" />
                                </div>
                                <div>
                                    <h4 className="text-xs font-bold text-gray-900">7-Day Auto-Pruning</h4>
                                    <p className="text-[11px] text-gray-500 mt-0.5 leading-normal">
                                        To maintain absolute privacy and high performance, all direct messages automatically expire and clean up after 7 days of inactivity.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={() => setStep(1)}
                            className="w-full py-3 bg-messenger hover:bg-blue-600 text-white rounded-xl font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 active:scale-[0.99]"
                        >
                            <span>Start Identity Setup</span>
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    </div>
                )}

                {step === 1 && (
                    <form onSubmit={handleStep1Submit} className="space-y-6">
                        <div className="text-center">
                            <div className="w-14 h-14 bg-messenger/10 text-messenger rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-sm">
                                <MessageSquare className="w-7 h-7" />
                            </div>
                            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-messenger text-[11px] font-extrabold uppercase tracking-wider">
                                Step 1 of 2
                            </span>
                            <h1 className="text-2xl font-extrabold text-gray-900 mt-2">Choose Display Name</h1>
                            <p className="text-gray-500 text-xs mt-1">
                                What would you like peers across channels and DMs to call you?
                            </p>
                        </div>

                        <div className="pt-2">
                            <label htmlFor="display-name-input" className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-2">
                                Display Name
                            </label>
                            <input
                                id="display-name-input"
                                type="text"
                                required
                                maxLength={25}
                                value={localUsername}
                                onChange={(e) => setLocalUsername(e.target.value)}
                                className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-messenger/20 focus:border-messenger focus:bg-white transition-all text-gray-900 placeholder-gray-400 font-bold text-base shadow-inner"
                                placeholder="e.g. Alex, John Doe..."
                                autoFocus
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={!localUsername.trim()}
                            className="w-full py-3.5 bg-messenger hover:bg-blue-600 disabled:opacity-40 text-white rounded-xl font-bold text-base shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 active:scale-[0.99]"
                        >
                            <span>Continue to Customization</span>
                            <ArrowRight className="w-5 h-5" />
                        </button>
                    </form>
                )}

                {step === 2 && (
                    <form onSubmit={handleFinalJoin} className="space-y-6">
                        <div className="text-center">
                            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-messenger text-[11px] font-extrabold uppercase tracking-wider">
                                Step 2 of 2
                            </span>
                            <h2 className="text-2xl font-extrabold text-gray-900 mt-2">Customize Identity</h2>
                            <p className="text-gray-500 text-xs mt-1">
                                Pick a badge color and preview your appearance in chat
                            </p>
                        </div>

                        {/* Live Preview Card */}
                        <div className="p-4 bg-gray-50 border border-gray-200/80 rounded-2xl shadow-sm space-y-3">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                Live Badge Preview
                            </div>
                            <div className="flex items-center gap-3.5 bg-white p-3 rounded-xl border border-gray-100 shadow-sm">
                                <div 
                                    className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-extrabold text-white shrink-0 shadow-sm relative transition-colors duration-200"
                                    style={{ backgroundColor: selectedColor }}
                                >
                                    {initials}
                                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></span>
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5">
                                        <span className="font-extrabold text-sm truncate text-gray-900">
                                            {localUsername.trim() || 'User'}
                                        </span>
                                        <span className="text-xs font-mono bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded font-bold">
                                            {displayTag}
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-gray-500 truncate flex items-center gap-1 mt-0.5">
                                        <ShieldCheck className="w-3.5 h-3.5 text-green-600" /> Active online peer
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Color Swatch Picker */}
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-2.5">
                                Select Badge Color
                            </label>
                            <div className="grid grid-cols-5 gap-2.5" role="radiogroup" aria-label="Select Badge Color">
                                {AVATAR_COLORS.map((color) => {
                                    const isSelected = selectedColor === color;
                                    return (
                                        <button
                                            key={color}
                                            type="button"
                                            onClick={() => setSelectedColor(color)}
                                            role="radio"
                                            aria-checked={isSelected}
                                            aria-label={`Color swatch ${color}`}
                                            className={`w-full aspect-square rounded-xl flex items-center justify-center transition-all ${isSelected ? 'ring-2 ring-offset-2 ring-gray-900 scale-105 shadow-md' : 'hover:scale-105 opacity-85 hover:opacity-100'}`}
                                            style={{ backgroundColor: color }}
                                        >
                                            {isSelected && <Check className="w-5 h-5 text-white stroke-[3]" />}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center gap-3 pt-1">
                            <button
                                type="button"
                                onClick={() => setStep(1)}
                                className="px-4 py-3.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-sm transition-colors flex items-center justify-center shrink-0"
                            >
                                <ArrowLeft className="w-4 h-4 mr-1" /> Back
                            </button>
                            <button
                                type="submit"
                                disabled={!localUsername.trim()}
                                className="flex-1 py-3.5 bg-messenger hover:bg-blue-600 text-white rounded-xl font-bold text-base shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 active:scale-[0.99]"
                            >
                                <span>Join Chats</span>
                                <ArrowRight className="w-5 h-5" />
                            </button>
                        </div>
                    </form>
                )}
            </main>

            {/* Bottom Footer Details */}
            <footer className="w-full max-w-md text-center py-4 text-xs text-gray-400 space-y-1">
                <p>
                    Direct messages auto-prune after 7 days of inactivity.
                </p>
                <p className="font-semibold text-gray-400/80">
                    Powered by real-time WebRTC & Socket.IO
                </p>
            </footer>
        </div>
    );
};
