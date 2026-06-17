import { useRef, useLayoutEffect, useState } from 'react';
import { Bubble } from '../ui/Bubble';
import { ReactionMenu } from './ReactionMenu';
import { MediaPreviewModal } from '../ui/MediaPreviewModal';
import { PendingBubble } from '../ui/PendingBubble';
import { Loader2, MessageSquare } from 'lucide-react';

export const MessageList = ({ 
    messages, 
    pendingUploads = [],
    isLoadingHistory, 
    allHistoryLoaded, 
    onRequestHistory,
    typingUsers,
    onToggleReaction
}) => {
    const listRef = useRef(null);
    const [reactionMenu, setReactionMenu] = useState({ isOpen: false, msgId: null, position: null });
    const [previewModal, setPreviewModal] = useState({ isOpen: false, type: null, src: null });

    // Handle Infinite Scroll to Top
    const handleScroll = () => {
        if (!listRef.current) return;
        if (listRef.current.scrollTop <= 10 && !isLoadingHistory && !allHistoryLoaded && messages.length > 0) {
            onRequestHistory(messages[0].id);
        }
    };

    // Auto-scroll to bottom logic (preserves scroll position if scrolling up for history)
    useLayoutEffect(() => {
        if (!listRef.current) return;
        const container = listRef.current;
        // Basic auto scroll logic (can be refined to check if already scrolled up)
        container.scrollTop = container.scrollHeight;
    }, [messages.length > 0 && messages[messages.length - 1]?.id]); // Trigger mostly on new message

    return (
        <div ref={listRef} onScroll={handleScroll} className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-6 space-y-1.5 sm:space-y-2 relative flex flex-col">
            
            {/* Loading Indicator */}
            {isLoadingHistory && (
                <div className="text-center py-4">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto text-gray-400" />
                </div>
            )}

            {/* Messages */}
            {messages.map(msg => (
                <Bubble 
                    key={msg.id} 
                    message={msg} 
                    onShowReactionMenu={(msgId, position) => setReactionMenu({ isOpen: true, msgId, position })}
                    onToggleReaction={onToggleReaction}
                    onOpenPreview={(type, src) => setPreviewModal({ isOpen: true, type, src })}
                />
            ))}

            {/* Pending Uploads */}
            {pendingUploads.map(upload => (
                <PendingBubble key={upload.id} upload={upload} />
            ))}

            {/* Typing Indicator */}
            {typingUsers.length > 0 && (
                <div className="flex w-full justify-start mt-2 animate-pop-in shrink-0">
                    <div className="flex items-end max-w-[85%] sm:max-w-[70%]">
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gray-200 flex items-center justify-center shrink-0 mr-1.5 sm:mr-2 text-[10px] sm:text-xs font-bold text-gray-600 shadow-sm opacity-50">
                            <MessageSquare className="w-3 h-3 sm:w-4 sm:h-4" />
                        </div>
                        <div className="flex flex-col">
                            <div className="px-3 py-2 sm:px-4 sm:py-2 bg-gray-100 rounded-[20px] rounded-bl-[4px] border border-gray-200 flex items-center gap-1 w-fit h-[32px] sm:h-[36px]">
                                <div className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-typing-bounce" style={{ animationDelay: '-0.32s' }}></div>
                                <div className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-typing-bounce" style={{ animationDelay: '-0.16s' }}></div>
                                <div className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-typing-bounce"></div>
                            </div>
                            <span className="text-[10px] sm:text-[11px] text-gray-400 ml-2 mt-0.5 font-medium tracking-wide">
                                {typingUsers.length === 1 ? `${typingUsers[0]} is typing...` : typingUsers.length === 2 ? `${typingUsers[0]} and ${typingUsers[1]} are typing...` : 'Several people are typing...'}
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* Global Reaction Menu Layer */}
            {reactionMenu.isOpen && (
                <ReactionMenu 
                    position={reactionMenu.position} 
                    messageId={reactionMenu.msgId} 
                    onClose={() => setReactionMenu({ isOpen: false, msgId: null, position: null })}
                    onReact={(msgId, emoji) => onToggleReaction(msgId, emoji, false)}
                />
            )}

            {/* Media Preview Modal */}
            <MediaPreviewModal 
                isOpen={previewModal.isOpen}
                type={previewModal.type}
                src={previewModal.src}
                onClose={() => setPreviewModal({ ...previewModal, isOpen: false })}
            />
        </div>
    );
};