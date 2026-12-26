import { io } from 'socket.io-client';

const socket = io(window.location.origin, {
  transports: ['websocket'],
  upgrade: false,
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1500,
});

export default socket;
