import { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';

export function useSocket() {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [state, setState] = useState(null);
  const [audienceURL, setAudienceURL] = useState(null);
  const socketRef = useRef(null);

  useEffect(() => {
    // Determine socket server URL based on current hostname
    // If accessing via network IP, use that IP for socket connection
    const hostname = window.location.hostname;
    const socketURL = (hostname === 'localhost' || hostname === '127.0.0.1') 
      ? 'http://localhost:3001'
      : `http://${hostname}:3001`;

    console.log('Connecting to socket server:', socketURL);

    // Create socket connection
    const newSocket = io(socketURL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5
    });
    socketRef.current = newSocket;

    newSocket.on('connect', () => {
      console.log('Connected to server');
      setConnected(true);
      // Request audience URL after connection
      setTimeout(() => {
        console.log('Requesting audience URL from server...');
        newSocket.emit('request-audience-url');
      }, 500);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('Disconnected from server:', reason);
      setConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      console.error('Connection error:', error);
      setConnected(false);
    });

    // Check initial connection status
    if (newSocket.connected) {
      setConnected(true);
    }

    newSocket.on('state-sync', (serverState) => {
      setState(serverState);
    });

    newSocket.on('audience-url', (data) => {
      console.log('Received audience URL:', data.url);
      setAudienceURL(data.url);
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  return { socket, connected, state, audienceURL };
}

