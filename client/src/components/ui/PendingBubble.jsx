import React from 'react';

export const PendingBubble = ({ upload }) => {
    const { type, previewUrl, progress } = upload;

    // SVG parameters for circular progress
    const radius = 20;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (progress / 100) * circumference;

    return (
        <div className="group relative flex w-full animate-pop-in justify-end mb-1 sm:mb-2 opacity-80">
            <div className="flex flex-col max-w-[85%] sm:max-w-[70%] md:max-w-[60%] items-end">
                <div className="relative overflow-hidden rounded-2xl rounded-br-[4px] shadow-sm border border-gray-200 bg-gray-100 max-w-[200px] sm:max-w-[280px]">
                    {type === 'image' || type === 'video' ? (
                        <div className="relative w-full">
                            {type === 'image' ? (
                                <img 
                                    src={previewUrl} 
                                    alt="Uploading preview" 
                                    className="w-full object-contain aspect-video blur-[2px] brightness-75" 
                                />
                            ) : (
                                <video 
                                    src={previewUrl} 
                                    className="w-full object-cover aspect-video blur-[2px] brightness-75" 
                                    preload="metadata"
                                />
                            )}
                            {/* Circular Progress Overlay */}
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="relative w-14 h-14 bg-black/40 rounded-full flex items-center justify-center backdrop-blur-sm shadow-lg">
                                    <svg className="w-12 h-12 transform -rotate-90">
                                        {/* Background Circle */}
                                        <circle
                                            cx="24"
                                            cy="24"
                                            r={radius}
                                            stroke="currentColor"
                                            strokeWidth="3"
                                            fill="transparent"
                                            className="text-white/20"
                                        />
                                        {/* Progress Circle */}
                                        <circle
                                            cx="24"
                                            cy="24"
                                            r={radius}
                                            stroke="currentColor"
                                            strokeWidth="3"
                                            fill="transparent"
                                            strokeDasharray={circumference}
                                            strokeDashoffset={strokeDashoffset}
                                            className="text-white transition-all duration-300 ease-out"
                                        />
                                    </svg>
                                </div>
                            </div>
                        </div>
                    ) : (
                        // Fallback for audio or other files
                        <div className="px-4 py-3 bg-messenger text-white/90 min-w-[120px] flex items-center justify-between gap-3">
                            <span className="text-sm font-medium">Uploading...</span>
                            <span className="text-xs font-bold">{progress}%</span>
                        </div>
                    )}
                </div>
                <span className="text-[10px] text-gray-400 mt-1 font-medium tracking-wide">Sending...</span>
            </div>
        </div>
    );
};
