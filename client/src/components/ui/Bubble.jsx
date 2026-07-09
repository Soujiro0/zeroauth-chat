import React, { useState, useRef, useEffect } from 'react';
import { useUser } from '../../contexts/UserContext';
import { Avatar } from '../ui/Avatar';
import { Play, Pause } from 'lucide-react';

export const Bubble = ({ message, onShowReactionMenu, onToggleReaction, onOpenPreview }) => {
    const { username } = useUser();
    const isMine = message.username === username;
    const [longPressTimer, setLongPressTimer] = useState(null);

    const audioRef = useRef(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [audioProgress, setAudioProgress] = useState(0);
    const [durationText, setDurationText] = useState('0:00');

    const handlePointerDown = (e) => {
        if (e.button && e.button !== 0) return;
        if (e.target.closest('button, a, audio, .reaction-badge, img')) return;

        const x = e.clientX || (e.touches && e.touches[0].clientX);
        const y = e.clientY || (e.touches && e.touches[0].clientY);

        const timer = setTimeout(() => {
            if (navigator.vibrate) navigator.vibrate(30);
            onShowReactionMenu(message.id, { x, y });
        }, 500);
        setLongPressTimer(timer);
    };

    const cancelLongPress = () => {
        if (longPressTimer) clearTimeout(longPressTimer);
    };

    const formatTime = (time) => {
        if (isNaN(time)) return "0:00";
        const mins = Math.floor(time / 60);
        const secs = Math.floor(time % 60).toString().padStart(2, '0');
        return `${mins}:${secs}`;
    };

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio || message.type !== 'audio') return;

        const setAudioData = () => {
            if (audio.duration !== Infinity) setDurationText(formatTime(audio.duration));
        };
        const setAudioTime = () => {
            setAudioProgress((audio.currentTime / audio.duration) * 100);
            setDurationText(formatTime(audio.currentTime));
        };
        const handleEnded = () => {
            setIsPlaying(false);
            setAudioProgress(0);
            setDurationText(formatTime(audio.duration));
        };

        audio.addEventListener('loadedmetadata', setAudioData);
        audio.addEventListener('timeupdate', setAudioTime);
        audio.addEventListener('ended', handleEnded);

        return () => {
            audio.removeEventListener('loadedmetadata', setAudioData);
            audio.removeEventListener('timeupdate', setAudioTime);
            audio.removeEventListener('ended', handleEnded);
        };
    }, [message.type]);

    const togglePlay = () => {
        if (!audioRef.current) return;
        if (isPlaying) {
            audioRef.current.pause();
        } else {
            audioRef.current.play();
        }
        setIsPlaying(!isPlaying);
    };

    const bubbleStyle = isMine 
        ? 'bg-messenger text-white rounded-[20px] rounded-br-[4px] shadow-sm'
        : 'bg-gray-100 text-gray-900 rounded-[20px] rounded-bl-[4px] border border-gray-200';

    const renderContent = () => {
        if (message.type === 'image') {
            return (
                <img 
                    src={message.content} 
                    alt="Upload" 
                    className="w-full max-w-[200px] sm:max-w-[280px] rounded-2xl cursor-pointer hover:opacity-90 object-contain shadow-sm border border-gray-200" 
                    onClick={() => onOpenPreview('image', message.content)} 
                />
            );
        }

        if (message.type === 'video') {
            // Default thumbnail fallback if not provided in older messages (though we didn't have videos before)
            const thumbSrc = message.thumbnail || message.content.replace('.mp4', '_thumb.webp');
            
            return (
                <div 
                    className="relative w-full max-w-[200px] sm:max-w-[280px] cursor-pointer group"
                    onClick={() => onOpenPreview('video', message.content)}
                >
                    <img 
                        src={thumbSrc} 
                        alt="Video Thumbnail" 
                        className="w-full rounded-2xl object-cover shadow-sm border border-gray-200 group-hover:opacity-90 transition-opacity aspect-video" 
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-12 h-12 bg-black/50 rounded-full flex items-center justify-center backdrop-blur-sm group-hover:scale-110 transition-transform shadow-md">
                            <Play className="w-6 h-6 text-white translate-x-[2px]" fill="white" />
                        </div>
                    </div>
                </div>
            );
        }
        
        if (message.type === 'audio') {
            const btnColor = isMine ? 'bg-white/20 hover:bg-white/30 text-white' : 'bg-gray-200 hover:bg-gray-300 text-gray-800';
            const trackColor = isMine ? 'bg-black/20' : 'bg-gray-300';
            const progressColor = isMine ? 'bg-white' : 'bg-messenger';

            return (
                <div className={`px-3 py-2 sm:px-4 sm:py-2.5 ${bubbleStyle}`}>
                    <div className="flex items-center gap-2 sm:gap-3 min-w-[180px] sm:min-w-[220px] select-none">
                        <button onClick={togglePlay} className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors shrink-0 ${btnColor}`}>
                            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 translate-x-1px" />}
                        </button>
                        <div className={`flex-1 h-1.5 rounded-full relative overflow-hidden ${trackColor}`}>
                            <div className={`absolute top-0 left-0 h-full transition-all duration-75 ${progressColor}`} style={{ width: `${audioProgress}%` }}></div>
                        </div>
                        <span className="text-[11px] sm:text-xs font-semibold shrink-0 w-8 text-right opacity-90">{durationText}</span>
                        <audio ref={audioRef} src={message.content} className="hidden" preload="metadata"></audio>
                    </div>
                </div>
            );
        }

        return (
            <div className={`px-3.5 py-2 sm:px-4 sm:py-2 text-[14px] sm:text-[15px] ${bubbleStyle}`}>
                <p className="wrap-break-word leading-relaxed">{message.content}</p>
            </div>
        );
    };

    const emojiMap = {};
    (message.reactions || []).forEach(r => {
        if (!emojiMap[r.emoji]) emojiMap[r.emoji] = { count: 0, users: [] };
        emojiMap[r.emoji].count++;
        emojiMap[r.emoji].users.push(r.username);
    });
    
    const hasReactions = Object.keys(emojiMap).length > 0;

    return (
        // Adjusted padding based on whether reactions exist to prevent overlap
        <div 
            className={`group relative flex w-full animate-pop-in ${isMine ? 'justify-end' : 'justify-start'} ${hasReactions ? 'mb-4' : 'mb-1 sm:mb-2'}`}
            onPointerDown={handlePointerDown}
            onPointerUp={cancelLongPress}
            onPointerLeave={cancelLongPress}
        >
            {!isMine && <Avatar name={message.username} size="sm" color={message.senderColor} />}
            
            <div className={`flex flex-col max-w-[85%] sm:max-w-[70%] md:max-w-[60%] ${isMine ? 'items-end' : 'items-start'} ${!isMine ? 'ml-1.5 sm:ml-2' : ''}`}>
                {!isMine && (
                    <div className="flex items-center gap-1.5 ml-2 sm:ml-3 mb-0.5 sm:mb-1">
                        <span className="text-[10px] sm:text-[11px] font-bold" style={{ color: message.senderColor || '#64748B' }}>
                            {message.username}
                        </span>
                        {message.senderTag && (
                            <span className="text-[9px] sm:text-[10px] font-mono text-slate-400 bg-slate-100 px-1 py-0.2 rounded font-semibold">
                                {message.senderTag}
                            </span>
                        )}
                    </div>
                )}
                
                <div className="relative">
                    {renderContent()}

                    <div className={`absolute top-1/2 -translate-y-1/2 ${isMine ? '-left-10' : '-right-10'} hidden sm:group-hover:flex w-7 h-7 rounded-full bg-white border border-gray-200 items-center justify-center cursor-pointer shadow-sm text-gray-400 hover:text-gray-600 hover:bg-gray-50`} onClick={(e) => { e.stopPropagation(); onShowReactionMenu(message.id, { x: e.clientX, y: e.clientY }); }}>
                        <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>
                    </div>

                    {/* Reactions moved to normal document flow beneath the bubble */}
                    {hasReactions && (
                        <div className={`flex flex-wrap gap-1 mt-1 ${isMine ? 'justify-end' : 'justify-start'} z-10 w-full`}>
                            {Object.entries(emojiMap).map(([emoji, data]) => {
                                const didIReact = data.users.includes(username);
                                return (
                                    <button 
                                        key={emoji}
                                        onClick={(e) => { e.stopPropagation(); onToggleReaction(message.id, emoji, didIReact); }}
                                        title={data.users.join(', ')}
                                        className={`flex items-center gap-1 bg-white border rounded-full px-1.5 py-0.5 text-[11px] shadow-sm cursor-pointer hover:scale-105 transition-transform ${didIReact ? 'border-messenger bg-blue-50 text-messenger' : 'border-gray-200'}`}
                                    >
                                        <span>{emoji}</span>
                                        {data.count > 1 && <span className="font-semibold">{data.count}</span>}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};