import { io } from 'socket.io-client';

// Initialize the socket connection globally
export const socket = io(window.location.origin, {
    autoConnect: true
});