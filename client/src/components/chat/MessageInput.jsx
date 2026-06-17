import { useState, useRef } from 'react';
import { useSocket } from '../../contexts/SocketContext';
import { useUser } from '../../contexts/UserContext';
import { uploadFile } from '../../services/api';
import { ImagePlus, Mic, SendHorizontal, Trash2, StopCircle, Play, Pause, Loader2 } from 'lucide-react';

export const MessageInput = ({ setPendingUploads, roomId }) => {
    const { socket } = useSocket();
    const { username } = useUser();
    
    // Text State
    const [text, setText] = useState('');
    const typingTimeoutRef = useRef(null);
    const fileInputRef = useRef(null);

    // Audio Recording State
    const [isRecording, setIsRecording] = useState(false);
    const [audioBlob, setAudioBlob] = useState(null);
    const [audioPreviewUrl, setAudioPreviewUrl] = useState(null);
    const [isUploading, setIsUploading] = useState(false);
    
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const visualizerRef = useRef(null);
    const visFrameRef = useRef(null);
    const audioContextRef = useRef(null);

    // Audio Preview State
    const previewAudioRef = useRef(null);
    const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);

    // Handle Text Input & Typing Status
    const handleTextChange = (e) => {
        setText(e.target.value);
        socket.emit('typing', { username, roomId });
        
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => {
            socket.emit('stop_typing', { username, roomId });
        }, 2000);
    };

    const handleSendText = (e) => {
        e.preventDefault();
        if (!text.trim()) return;
        
        socket.emit('chat_message', { username, content: text.trim(), type: 'text', roomId });
        socket.emit('stop_typing', { username, roomId });
        clearTimeout(typingTimeoutRef.current);
        setText('');
    };

    // Handle Image/Video Upload
    const handleImageChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const isVideo = file.type.startsWith('video/');
        const type = isVideo ? 'video' : 'image';
        
        const uploadId = Date.now().toString();
        const previewUrl = URL.createObjectURL(file);
        
        // Add to pending uploads
        setPendingUploads(prev => [...prev, { id: uploadId, type, previewUrl, progress: 0 }]);
        
        try {
            const data = await uploadFile(file, type, (progress) => {
                setPendingUploads(prev => prev.map(p => p.id === uploadId ? { ...p, progress } : p));
            });
            
            if (data.url) {
                const messageData = { username, content: data.url, type, roomId };
                if (isVideo && data.thumbnail) {
                    messageData.thumbnail = data.thumbnail;
                }
                socket.emit('chat_message', messageData);
            }
        } catch (error) {
            console.error("Upload failed", error);
            alert("Upload failed. File might be too large.");
        } finally {
            if (fileInputRef.current) fileInputRef.current.value = '';
            setPendingUploads(prev => prev.filter(p => p.id !== uploadId));
            URL.revokeObjectURL(previewUrl);
        }
    };

    // Audio Visualizer Logic
    const startVisualizer = (stream) => {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        audioContextRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        
        const update = () => {
            if (!visualizerRef.current) return;
            analyser.getByteFrequencyData(dataArray);
            
            const bars = visualizerRef.current.children;
            for (let i = 0; i < bars.length; i++) {
                const value = dataArray[i * 3 + 2] || 0;
                const height = Math.max(4, (value / 255) * 24);
                bars[i].style.height = `${height}px`;
            }
            visFrameRef.current = requestAnimationFrame(update);
        };
        update();
    };

    const stopVisualizer = () => {
        if (audioContextRef.current) audioContextRef.current.close();
        if (visFrameRef.current) cancelAnimationFrame(visFrameRef.current);
        if (visualizerRef.current) {
            Array.from(visualizerRef.current.children).forEach(bar => bar.style.height = '4px');
        }
    };

    // Recording Controls
    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);
            audioChunksRef.current = [];

            mediaRecorderRef.current.ondataavailable = (e) => {
                if (e.data.size > 0) audioChunksRef.current.push(e.data);
            };

            mediaRecorderRef.current.onstop = () => {
                stopVisualizer();
                const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                setAudioBlob(blob);
                setAudioPreviewUrl(URL.createObjectURL(blob));
            };

            mediaRecorderRef.current.start();
            setIsRecording(true);
            startVisualizer(stream);
        } catch (err) {
            console.error('Mic access denied:', err);
            alert('Mic access required.');
        }
    };

    const stopRecording = (cancel = false) => {
        if (!mediaRecorderRef.current) return;
        mediaRecorderRef.current.stop();
        mediaRecorderRef.current.stream.getTracks().forEach(t => t.stop());
        setIsRecording(false);
        if (cancel) {
            setAudioBlob(null);
            setAudioPreviewUrl(null);
        }
    };

    // Preview Controls
    const discardPreview = () => {
        setAudioBlob(null);
        if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
        setAudioPreviewUrl(null);
    };

    const sendAudio = async () => {
        if (!audioBlob) return;
        setIsUploading(true);
        const uploadId = Date.now().toString();
        
        // Add to pending uploads for audio
        setPendingUploads(prev => [...prev, { id: uploadId, type: 'audio', progress: 0 }]);
        
        try {
            const data = await uploadFile(audioBlob, 'audio', (progress) => {
                setPendingUploads(prev => prev.map(p => p.id === uploadId ? { ...p, progress } : p));
            });
            if (data.url) socket.emit('chat_message', { username, content: data.url, type: 'audio', roomId });
            discardPreview();
        } catch (error) {
            console.error("Audio upload failed", error);
        } finally {
            setIsUploading(false);
            setPendingUploads(prev => prev.filter(p => p.id !== uploadId));
        }
    };

    return (
        <footer className="p-2 sm:p-4 bg-white border-t border-gray-100 shrink-0 relative">
            {/* Hidden File Input */}
            <input type="file" ref={fileInputRef} accept="image/*,video/*" className="hidden" onChange={handleImageChange} />

            {/* Default Text Input State */}
            {!isRecording && !audioPreviewUrl && (
                <form onSubmit={handleSendText} className="flex items-end gap-1.5 sm:gap-2 max-w-4xl mx-auto">
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="p-2 sm:p-2.5 text-messenger hover:bg-gray-100 rounded-full transition-colors shrink-0">
                        <ImagePlus className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                    
                    <button type="button" onClick={startRecording} className="p-2 sm:p-2.5 text-messenger hover:bg-gray-100 rounded-full transition-colors shrink-0">
                        <Mic className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                    
                    <div className="flex-1 bg-gray-100 rounded-3xl flex items-center p-0.5 sm:p-1 min-h-[40px] sm:min-h-[44px]">
                        <input 
                            type="text" 
                            value={text} 
                            onChange={handleTextChange} 
                            className="w-full bg-transparent px-3 sm:px-4 py-2 sm:py-2.5 outline-none text-[15px] sm:text-base text-gray-900 placeholder-gray-500" 
                            placeholder="Aa" 
                        />
                    </div>
                    
                    <button type="submit" className="p-2 sm:p-2.5 text-messenger hover:bg-gray-100 rounded-full transition-colors shrink-0">
                        <SendHorizontal className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                </form>
            )}

            {/* Audio Recording State Overlay */}
            {isRecording && (
                <div className="absolute inset-0 bg-white z-20 flex items-center px-2 sm:px-4">
                    <div className="flex items-center w-full justify-between max-w-4xl mx-auto h-full">
                        <button type="button" onClick={() => stopRecording(true)} className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors">
                            <Trash2 className="w-5 h-5 sm:w-6 sm:h-6" />
                        </button>
                        
                        <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-3 flex-1 justify-center overflow-hidden">
                            <div className="flex items-center gap-2">
                                <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse shrink-0"></div>
                                <span className="text-sm font-medium text-gray-700 hidden sm:block">Recording...</span>
                            </div>
                            <div ref={visualizerRef} className="flex items-center gap-[3px] h-6 px-2">
                                {[...Array(6)].map((_, i) => (
                                    <div key={i} className="w-1 bg-red-400 rounded-full h-1 transition-all duration-75"></div>
                                ))}
                            </div>
                        </div>

                        <button type="button" onClick={() => stopRecording(false)} className="p-2 text-messenger hover:bg-blue-50 rounded-full transition-colors">
                            <StopCircle className="w-6 h-6 sm:w-7 sm:h-7" />
                        </button>
                    </div>
                </div>
            )}

            {/* Audio Preview State Overlay */}
            {!isRecording && audioPreviewUrl && (
                <div className="absolute inset-0 bg-white z-20 flex items-center px-2 sm:px-4">
                    <div className="flex items-center w-full justify-between max-w-4xl mx-auto h-full">
                        <button type="button" onClick={discardPreview} className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors">
                            <Trash2 className="w-5 h-5 sm:w-6 sm:h-6" />
                        </button>
                        
                        <div className="flex items-center flex-1 mx-2 sm:mx-4 bg-gray-100 rounded-full px-2 py-1.5 sm:px-3 sm:py-2 max-w-sm">
                            <button onClick={() => {
                                if (previewAudioRef.current?.paused) {
                                    previewAudioRef.current.play();
                                    setIsPreviewPlaying(true);
                                } else {
                                    previewAudioRef.current?.pause();
                                    setIsPreviewPlaying(false);
                                }
                            }} className="p-1.5 text-gray-700 hover:text-messenger transition-colors">
                                {isPreviewPlaying ? <Pause className="w-4 h-4 sm:w-5 sm:h-5" /> : <Play className="w-4 h-4 sm:w-5 sm:h-5" />}
                            </button>
                            <div className="flex-1 mx-2 h-1.5 bg-gray-300 rounded-full overflow-hidden">
                                <div className="h-full bg-messenger transition-all" style={{ width: previewAudioRef.current ? `${(previewAudioRef.current.currentTime / previewAudioRef.current.duration) * 100}%` : '0%' }}></div>
                            </div>
                            <audio 
                                ref={previewAudioRef} 
                                src={audioPreviewUrl} 
                                onEnded={() => setIsPreviewPlaying(false)}
                                onTimeUpdate={() => setIsPreviewPlaying(true)} // Forces re-render for progress bar
                            />
                        </div>

                        <button type="button" onClick={sendAudio} disabled={isUploading} className="p-2 sm:p-2.5 text-white bg-messenger hover:bg-blue-600 disabled:bg-blue-300 rounded-full transition-colors shadow-md">
                            {isUploading ? <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" /> : <SendHorizontal className="w-4 h-4 sm:w-5 sm:h-5 translate-x-[-1px] translate-y-[1px]" />}
                        </button>
                    </div>
                </div>
            )}
        </footer>
    );
};