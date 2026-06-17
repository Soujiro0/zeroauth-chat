import { useEffect } from 'react';
import { X, Download } from 'lucide-react';

export const MediaPreviewModal = ({ isOpen, type, src, onClose }) => {
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        
        if (isOpen) {
            window.addEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'hidden'; // Prevent background scrolling
        }
        
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'auto';
        };
    }, [isOpen, onClose]);

    if (!isOpen || !src) return null;

    const handleDownload = (e) => {
        e.stopPropagation();
        const link = document.createElement('a');
        link.href = src;
        link.download = src.split('/').pop() || 'download';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div 
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xl animate-pop-in cursor-pointer"
            onClick={onClose}
        >
            {/* Top Navigation Bar with Glassmorphism */}
            <div className="absolute top-0 left-0 right-0 h-20 bg-gradient-to-b from-black/60 to-transparent flex items-center justify-end px-4 sm:px-8 z-50 pointer-events-none">
                <div className="flex items-center gap-3 pointer-events-auto">
                    <button 
                        onClick={handleDownload}
                        className="p-2.5 sm:p-3 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-md transition-all duration-200"
                        title="Download"
                    >
                        <Download className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                    <button 
                        onClick={onClose}
                        className="p-2.5 sm:p-3 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 hover:rotate-90 rounded-full backdrop-blur-md transition-all duration-300"
                        title="Close"
                    >
                        <X className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                </div>
            </div>

            {/* Media Content Container */}
            <div 
                className="relative max-w-[95vw] sm:max-w-[85vw] max-h-[85vh] flex items-center justify-center cursor-default group"
                onClick={(e) => e.stopPropagation()} // Prevent click-through to close
            >
                {type === 'image' ? (
                    <img 
                        src={src} 
                        alt="Preview" 
                        className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl ring-1 ring-white/20"
                    />
                ) : (
                    <div className="relative rounded-xl overflow-hidden shadow-2xl ring-1 ring-white/20 bg-black/50">
                        <video 
                            src={src} 
                            controls 
                            autoPlay 
                            className="max-w-full max-h-[85vh] object-contain"
                        />
                    </div>
                )}
            </div>
        </div>
    );
};
