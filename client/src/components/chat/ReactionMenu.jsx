import { useEffect, useRef } from 'react';

export const ReactionMenu = ({ position, messageId, onClose, onReact }) => {
    const menuRef = useRef(null);

    // Close when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                onClose();
            }
        };
        // Use a slight delay so the trigger click doesn't immediately close it
        const timer = setTimeout(() => {
            document.addEventListener('click', handleClickOutside);
        }, 10);
        return () => {
            clearTimeout(timer);
            document.removeEventListener('click', handleClickOutside);
        };
    }, [onClose]);

    if (!position || !messageId) return null;

    const emojis = ['❤️', '😂', '😮', '😢', '😡', '👍'];
    
    // Position Calculations to keep it in viewport
    const menuWidth = 270;
    const menuHeight = 52;
    let posX = position.x - menuWidth / 2;
    let posY = position.y - menuHeight - 12;

    posX = Math.max(8, Math.min(posX, window.innerWidth - menuWidth - 8));
    if (posY < 8) posY = position.y + 16;

    return (
        <>
            <div className="fixed inset-0 z-[99] bg-black/5" aria-hidden="true" />
            <div 
                ref={menuRef}
                className="fixed z-[100] bg-white rounded-full px-2 py-1.5 shadow-lg border border-gray-100 flex gap-0.5 items-center animate-pop-in"
                style={{ left: posX, top: posY, transformOrigin: 'bottom center' }}
            >
                {emojis.map((emoji, index) => (
                    <button
                        key={emoji}
                        onClick={() => {
                            onReact(messageId, emoji);
                            onClose();
                        }}
                        className="w-10 h-10 text-[22px] rounded-full hover:bg-gray-100 transition-all hover:scale-125 active:scale-95 flex items-center justify-center animate-reaction-stagger opacity-0"
                        style={{ animationDelay: `${index * 0.04}s` }}
                        title={emoji}
                    >
                        {emoji}
                    </button>
                ))}
            </div>
        </>
    );
};