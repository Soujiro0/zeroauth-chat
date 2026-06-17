export class WebRTCService {
    constructor() {
        this.peerConnection = null;
        this.localStream = null;
        
        // Callbacks
        this.onRemoteStream = null;
        this.onIceCandidate = null;
        this.onConnectionStateChange = null;
    }

    async initialize() {
        console.log('[WebRTC] Initializing...');
        try {
            // Request audio only
            this.localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
            
            // STUN only config
            const config = {
                iceServers: [
                    { urls: 'stun:stun.l.google.com:19302' },
                    { urls: 'stun:stun1.l.google.com:19302' }
                ]
            };

            this.peerConnection = new RTCPeerConnection(config);

            // Add local tracks
            this.localStream.getTracks().forEach(track => {
                this.peerConnection.addTrack(track, this.localStream);
            });

            // Set up event listeners
            this.peerConnection.ontrack = (event) => {
                console.log('[WebRTC] Remote track received:', event.streams[0]);
                if (this.onRemoteStream && event.streams && event.streams[0]) {
                    this.onRemoteStream(event.streams[0]);
                }
            };

            this.peerConnection.onicecandidate = (event) => {
                if (event.candidate) {
                    console.log('[WebRTC] Local ICE candidate generated:', event.candidate.candidate);
                    if (this.onIceCandidate) {
                        this.onIceCandidate(event.candidate);
                    }
                } else {
                    console.log('[WebRTC] ICE candidate gathering complete.');
                }
            };

            this.peerConnection.onconnectionstatechange = () => {
                console.log('[WebRTC] Connection state changed:', this.peerConnection.connectionState);
                if (this.onConnectionStateChange) {
                    this.onConnectionStateChange(this.peerConnection.connectionState);
                }
            };

            return true;
        } catch (err) {
            console.error('Failed to initialize WebRTC:', err);
            return false;
        }
    }

    async createOffer() {
        console.log('[WebRTC] Creating offer...');
        if (!this.peerConnection) return null;
        try {
            const offer = await this.peerConnection.createOffer();
            await this.peerConnection.setLocalDescription(offer);
            console.log('[WebRTC] Offer created and set as local description.');
            return offer;
        } catch (err) {
            console.error('Error creating offer:', err);
            return null;
        }
    }

    async handleOffer(offer) {
        console.log('[WebRTC] Handling offer...');
        if (!this.peerConnection) return null;
        try {
            await this.peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
            const answer = await this.peerConnection.createAnswer();
            await this.peerConnection.setLocalDescription(answer);
            console.log('[WebRTC] Answer created and set as local description.');
            return answer;
        } catch (err) {
            console.error('Error handling offer:', err);
            return null;
        }
    }

    async handleAnswer(answer) {
        console.log('[WebRTC] Handling answer...');
        if (!this.peerConnection) return;
        try {
            await this.peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
            console.log('[WebRTC] Remote description set from answer.');
        } catch (err) {
            console.error('Error handling answer:', err);
        }
    }

    async addIceCandidate(candidate) {
        console.log('[WebRTC] Adding remote ICE candidate:', candidate.candidate);
        if (!this.peerConnection) return;
        try {
            await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
            console.error('Error adding ICE candidate:', err);
        }
    }

    toggleMute() {
        if (!this.localStream) return false;
        const audioTrack = this.localStream.getAudioTracks()[0];
        if (audioTrack) {
            audioTrack.enabled = !audioTrack.enabled;
            return !audioTrack.enabled; // returns true if muted
        }
        return false;
    }

    close() {
        console.log('[WebRTC] Closing connection...');
        if (this.localStream) {
            this.localStream.getTracks().forEach(track => track.stop());
            this.localStream = null;
        }
        if (this.peerConnection) {
            this.peerConnection.close();
            this.peerConnection = null;
        }
    }
}
