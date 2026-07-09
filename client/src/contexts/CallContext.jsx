import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { useSocket } from './SocketContext';
import { useUser } from './UserContext';
import { WebRTCService } from '../services/webrtc';

const CallContext = createContext();

export const useCall = () => useContext(CallContext);

export const CallProvider = ({ children }) => {
    const { socket } = useSocket();
    const { username } = useUser();

    // Call State
    const [callState, setCallState] = useState('idle'); // idle, outgoing, incoming, connected, ended
    const [remotePeer, setRemotePeer] = useState(null); // { username, socketId }
    const [callDuration, setCallDuration] = useState(0);
    const [isMuted, setIsMuted] = useState(false);
    const [connectionState, setConnectionState] = useState('new'); // ICE connection state
    const [endReason, setEndReason] = useState(null);

    // Refs
    const webrtcRef = useRef(null);
    const remoteAudioRef = useRef(null);
    const timerRef = useRef(null);
    const ringtoneTimerRef = useRef(null);
    const audioContextRef = useRef(null);
    const pendingCandidates = useRef([]);

    // Audio Context Setup
    const getAudioContext = useCallback(() => {
        if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioContextRef.current.state === 'suspended') {
            audioContextRef.current.resume();
        }
        return audioContextRef.current;
    }, []);

    const playTone = useCallback((freq, type, duration, startTimeOffset) => {
        const ctx = getAudioContext();
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime + startTimeOffset);

        gainNode.gain.setValueAtTime(0, ctx.currentTime + startTimeOffset);
        gainNode.gain.linearRampToValueAtTime(0.1, ctx.currentTime + startTimeOffset + 0.05);
        gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + startTimeOffset + duration - 0.05);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start(ctx.currentTime + startTimeOffset);
        osc.stop(ctx.currentTime + startTimeOffset + duration);
    }, [getAudioContext]);

    const startRingtone = useCallback((type) => {
        stopRingtone();
        const play = () => {
            if (type === 'outgoing') {
                playTone(440, 'sine', 0.4, 0);
                playTone(440, 'sine', 0.4, 0.5);
            } else if (type === 'incoming') {
                playTone(600, 'square', 0.1, 0);
                playTone(800, 'square', 0.1, 0.15);
                playTone(1000, 'square', 0.1, 0.3);
            }
        };
        play();
        ringtoneTimerRef.current = setInterval(play, type === 'outgoing' ? 3000 : 2000);
    }, [playTone]);

    const stopRingtone = useCallback(() => {
        if (ringtoneTimerRef.current) {
            clearInterval(ringtoneTimerRef.current);
            ringtoneTimerRef.current = null;
        }
    }, []);

    // Cleanup helper
    const cleanupCall = useCallback((reason = 'completed') => {
        if (webrtcRef.current) {
            webrtcRef.current.close();
            webrtcRef.current = null;
        }
        if (timerRef.current) {
            clearInterval(timerRef.current);
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }
        stopRingtone();
        if (remoteAudioRef.current) {
            remoteAudioRef.current.srcObject = null;
        }
        
        pendingCandidates.current = [];
        setEndReason(reason);
        setCallState('ended');
    }, [stopRingtone]);

    const dismissCall = useCallback(() => {
        setCallState('idle');
        setRemotePeer(null);
        setCallDuration(0);
        setIsMuted(false);
        setConnectionState('new');
        setEndReason(null);
    }, []);

    // Duration Timer
    const startDurationTimer = useCallback(() => {
        if (timerRef.current) {
            clearInterval(timerRef.current);
            clearTimeout(timerRef.current);
        }
        setCallDuration(0);
        timerRef.current = setInterval(() => {
            setCallDuration((prev) => prev + 1);
        }, 1000);
    }, []);

    // Socket Listeners Setup
    useEffect(() => {
        if (!socket) return;

        const handleCallIncoming = ({ callerSocketId, callerName, callerUuid, offer }) => {
            if (callState !== 'idle' && callState !== 'ended') {
                // Ignore if we're already busy
                return;
            }
            if (document.visibilityState === 'hidden') {
                socket.emit('call_unavailable', { callerSocketId });
                return;
            }
            setRemotePeer({ username: callerName, socketId: callerSocketId, uuid: callerUuid, offer });
            setCallState('incoming');
            setEndReason(null);
            startRingtone('incoming');

            // Timeout if not answered
            timerRef.current = setTimeout(() => {
                cleanupCall('missed');
            }, 30000);
        };

        const handleCallAccepted = async ({ answer }) => {
            stopRingtone();
            if (webrtcRef.current) {
                await webrtcRef.current.handleAnswer(answer);
                setCallState('connected');
                startDurationTimer();
                
                // Flush any buffered candidates now that remote description is set
                pendingCandidates.current.forEach(c => webrtcRef.current.addIceCandidate(c));
                pendingCandidates.current = [];
            }
        };

        const handleCallBusy = () => {
            cleanupCall('busy');
        };

        const handleCallRejected = () => {
            cleanupCall('rejected');
        };

        const handleCallUnavailable = () => {
            cleanupCall('unavailable');
        };

        const handleCallEnded = () => {
            cleanupCall('completed');
        };

        const handleIceCandidate = ({ candidate }) => {
            if (webrtcRef.current && webrtcRef.current.peerConnection && webrtcRef.current.peerConnection.remoteDescription) {
                webrtcRef.current.addIceCandidate(candidate);
            } else {
                pendingCandidates.current.push(candidate);
            }
        };

        socket.on('call_incoming', handleCallIncoming);
        socket.on('call_accepted', handleCallAccepted);
        socket.on('call_busy', handleCallBusy);
        socket.on('call_rejected', handleCallRejected);
        socket.on('call_unavailable', handleCallUnavailable);
        socket.on('call_ended', handleCallEnded);
        socket.on('ice_candidate', handleIceCandidate);

        return () => {
            socket.off('call_incoming', handleCallIncoming);
            socket.off('call_accepted', handleCallAccepted);
            socket.off('call_busy', handleCallBusy);
            socket.off('call_rejected', handleCallRejected);
            socket.off('call_unavailable', handleCallUnavailable);
            socket.off('call_ended', handleCallEnded);
            socket.off('ice_candidate', handleIceCandidate);
        };
    }, [socket, callState, cleanupCall, startDurationTimer, startRingtone, stopRingtone]);

    // Core Actions
    const initWebRTC = async (targetSocketId, targetUuid) => {
        const webrtc = new WebRTCService();
        webrtcRef.current = webrtc;

        webrtc.onRemoteStream = (stream) => {
            if (remoteAudioRef.current) {
                remoteAudioRef.current.srcObject = stream;
            }
        };

        webrtc.onIceCandidate = (candidate) => {
            socket.emit('ice_candidate', { targetSocketId, targetUuid, candidate });
        };

        webrtc.onConnectionStateChange = (state) => {
            setConnectionState(state);
            if (state === 'failed' || state === 'closed') {
                cleanupCall('completed');
            }
        };

        const success = await webrtc.initialize();
        if (!success) {
            dismissCall();
            alert('Could not access microphone.');
            return false;
        }
        return webrtc;
    };

    const startCall = async (targetUser) => {
        if (callState !== 'idle' && callState !== 'ended') return;
        setRemotePeer(targetUser);
        setCallState('outgoing');
        setEndReason(null);
        startRingtone('outgoing');

        const webrtc = await initWebRTC(targetUser.socketId, targetUser.uuid);
        if (webrtc) {
            const offer = await webrtc.createOffer();
            if (offer) {
                socket.emit('call_offer', { 
                    targetSocketId: targetUser.socketId, 
                    targetUuid: targetUser.uuid, 
                    offer, 
                    callerName: username 
                });
                
                // Timeout after 30s
                timerRef.current = setTimeout(() => {
                    socket.emit('call_end', { targetSocketId: targetUser.socketId, targetUuid: targetUser.uuid });
                    cleanupCall('missed');
                }, 30000);
            } else {
                dismissCall();
            }
        }
    };

    const acceptCall = async () => {
        if (callState !== 'incoming' || !remotePeer) return;
        
        // Clear the 30s timeout
        if (timerRef.current) clearTimeout(timerRef.current);
        stopRingtone();

        const webrtc = await initWebRTC(remotePeer.socketId, remotePeer.uuid);
        if (webrtc) {
            const answer = await webrtc.handleOffer(remotePeer.offer);
            if (answer) {
                socket.emit('call_answer', { callerSocketId: remotePeer.socketId, answer });
                setCallState('connected');
                startDurationTimer();
                
                // Flush any buffered candidates now that remote description is set
                pendingCandidates.current.forEach(c => webrtc.addIceCandidate(c));
                pendingCandidates.current = [];
            } else {
                dismissCall();
            }
        }
    };

    const rejectCall = () => {
        if (remotePeer) {
            socket.emit('call_reject', { callerSocketId: remotePeer.socketId });
        }
        dismissCall();
    };

    const endCall = () => {
        if (remotePeer) {
            socket.emit('call_end', { targetSocketId: remotePeer.socketId, targetUuid: remotePeer.uuid });
        }
        cleanupCall('completed');
    };

    const toggleMute = () => {
        if (webrtcRef.current) {
            const muted = webrtcRef.current.toggleMute();
            setIsMuted(muted);
        }
    };

    return (
        <CallContext.Provider value={{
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
        }}>
            {children}
            <audio ref={remoteAudioRef} autoPlay playsInline />
        </CallContext.Provider>
    );
};
