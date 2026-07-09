import React from 'react';
import { PhoneOff, Mic, MicOff, PhoneIncoming, Phone, X } from 'lucide-react';
import { useCall } from '../../contexts/CallContext';
import './CallOverlay.css';

export const CallOverlay = () => {
    const { 
        callState, 
        remotePeer, 
        callDuration, 
        isMuted, 
        connectionState, 
        endReason,
        startCall,
        acceptCall, 
        rejectCall, 
        endCall, 
        dismissCall,
        toggleMute 
    } = useCall();

    if (callState === 'idle' || !remotePeer) return null;

    const formatDuration = (seconds) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    const initials = (remotePeer.username || 'GU').substring(0, 2).toUpperCase();

    return (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/80 backdrop-blur-md text-white animate-pop-in">
            <div className="relative z-10 flex flex-col items-center justify-center space-y-10 max-w-sm w-full p-6 text-center">
                
                {/* Avatar & Pulse */}
                <div className="relative flex items-center justify-center w-40 h-40 mt-10">
                    {callState !== 'connected' && callState !== 'ended' && (
                        <>
                            <div className="absolute inset-0 rounded-full animate-pulse-ring border border-messenger/50 shadow-[0_0_30px_rgba(0,132,255,0.4)]"></div>
                            <div className="absolute inset-[-20px] rounded-full animate-pulse-ring delay-300 border border-messenger/30"></div>
                        </>
                    )}
                    <div 
                        className="w-32 h-32 rounded-full flex items-center justify-center text-5xl font-semibold tracking-wider border border-white/20 bg-white/10 backdrop-blur-xl shadow-2xl z-10 overflow-hidden relative"
                        style={remotePeer.avatarColor ? { backgroundColor: remotePeer.avatarColor } : undefined}
                    >
                        <span className="relative z-10 drop-shadow-md text-white">{initials}</span>
                    </div>
                </div>

                {/* Status Text */}
                <div className="space-y-3">
                    <h2 className="text-4xl font-semibold tracking-tight text-white drop-shadow-sm truncate max-w-[300px]">
                        {remotePeer.username}
                    </h2>
                    
                    {callState === 'outgoing' && (
                        <div className="flex items-center justify-center space-x-3 text-slate-300 font-medium pt-2">
                            <span className="uppercase tracking-widest text-sm text-messenger">Calling</span>
                            <span className="flex space-x-1.5">
                                <span className="animate-sound-wave delay-75 w-2 h-2 rounded-full bg-messenger"></span>
                                <span className="animate-sound-wave delay-150 w-2 h-2 rounded-full bg-messenger"></span>
                                <span className="animate-sound-wave delay-300 w-2 h-2 rounded-full bg-messenger"></span>
                            </span>
                        </div>
                    )}
                    
                    {callState === 'incoming' && (
                        <p className="pt-2 text-slate-300 font-medium uppercase tracking-widest text-sm text-messenger">Incoming Call</p>
                    )}
                    
                    {callState === 'connected' && (
                        <div className="flex flex-col items-center pt-2">
                            <p className="text-4xl font-light font-mono text-white tracking-widest drop-shadow-md">
                                {formatDuration(callDuration)}
                            </p>
                            {connectionState && connectionState !== 'connected' && (
                                <p className="text-xs text-yellow-400 mt-3 uppercase tracking-wider font-semibold bg-yellow-400/10 px-3 py-1 rounded-full backdrop-blur-md">{connectionState}</p>
                            )}
                        </div>
                    )}
                    
                    {callState === 'ended' && (
                        <div className="flex flex-col items-center pt-2 space-y-2">
                            {endReason === 'completed' && (
                                <p className="text-4xl font-light font-mono text-white tracking-widest drop-shadow-md">
                                    {formatDuration(callDuration)}
                                </p>
                            )}
                            <p className="text-sm text-gray-400 uppercase tracking-wider font-semibold">
                                {endReason === 'completed' ? 'Call Ended' : 
                                 endReason === 'missed' ? 'Didn\'t answer' :
                                 endReason === 'rejected' ? 'Call declined' :
                                 endReason === 'busy' ? 'User is busy' :
                                 endReason === 'unavailable' ? 'User is away' : 'Call ended'}
                            </p>
                        </div>
                    )}
                </div>

                {/* Action Buttons */}
                <div className="pt-12 pb-8 flex items-center justify-center gap-8 w-full">
                    {callState === 'ended' ? (
                        <>
                            <button 
                                onClick={dismissCall}
                                className="group w-16 h-16 rounded-full bg-gray-700 hover:bg-gray-600 flex items-center justify-center transition-all hover:scale-105"
                            >
                                <X className="w-7 h-7 text-white" />
                            </button>
                            <button 
                                onClick={() => startCall(remotePeer)}
                                className="group w-16 h-16 rounded-full bg-green-500 hover:bg-green-400 flex items-center justify-center transition-all hover:scale-105 shadow-[0_10px_20px_rgba(34,197,94,0.3)] hover:shadow-[0_10px_30px_rgba(34,197,94,0.5)]"
                            >
                                <Phone className="w-7 h-7 text-white" />
                            </button>
                        </>
                    ) : callState === 'incoming' ? (
                        <>
                            <button 
                                onClick={rejectCall}
                                className="group w-16 h-16 rounded-full bg-red-500 hover:bg-red-400 flex items-center justify-center transition-all hover:scale-105 shadow-[0_10px_20px_rgba(239,68,68,0.3)] hover:shadow-[0_10px_30px_rgba(239,68,68,0.5)]"
                            >
                                <PhoneOff className="w-7 h-7 text-white transition-transform group-hover:rotate-12" />
                            </button>
                            <button 
                                onClick={acceptCall}
                                className="group w-16 h-16 rounded-full bg-green-500 hover:bg-green-400 flex items-center justify-center transition-all hover:scale-105 shadow-[0_10px_20px_rgba(34,197,94,0.3)] hover:shadow-[0_10px_30px_rgba(34,197,94,0.5)] animate-bounce"
                            >
                                <PhoneIncoming className="w-7 h-7 text-white transition-transform group-hover:-rotate-12" />
                            </button>
                        </>
                    ) : (
                        <>
                            {callState === 'connected' && (
                                <button 
                                    onClick={toggleMute}
                                    className={`group w-16 h-16 rounded-full flex items-center justify-center transition-all border ${isMuted ? 'bg-white text-slate-900 border-white shadow-[0_0_20px_rgba(255,255,255,0.4)]' : 'bg-white/10 text-white border-white/20 hover:bg-white/20 backdrop-blur-md'}`}
                                >
                                    {isMuted ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7 transition-transform group-hover:scale-110" />}
                                </button>
                            )}
                            
                            {callState === 'connected' && (
                                <button 
                                    onClick={endCall}
                                    className="group w-20 h-20 rounded-full bg-red-500 hover:bg-red-400 flex items-center justify-center transition-all hover:scale-105 shadow-[0_10px_20px_rgba(239,68,68,0.3)] hover:shadow-[0_10px_30px_rgba(239,68,68,0.5)]"
                                >
                                    <PhoneOff className="w-8 h-8 text-white transition-transform group-hover:rotate-12" />
                                </button>
                            )}
                            {callState === 'outgoing' && (
                                <button 
                                    onClick={endCall}
                                    className="group w-20 h-20 rounded-full bg-red-500 hover:bg-red-400 flex items-center justify-center transition-all hover:scale-105 shadow-[0_10px_20px_rgba(239,68,68,0.3)] hover:shadow-[0_10px_30px_rgba(239,68,68,0.5)]"
                                >
                                    <PhoneOff className="w-8 h-8 text-white transition-transform group-hover:rotate-12" />
                                </button>
                            )}
                        </>
                    )}
                </div>

            </div>
        </div>
    );
};
