import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);
const SERVER_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export function SocketProvider({ children }) {
  const { currentUser } = useAuth();
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('pulse_token');
    if (!currentUser || !token) {
      setSocket(prev => { prev?.disconnect(); return null; });
      return;
    }

    const s = io(SERVER_URL, {
      auth:       { token },
      transports: ['websocket'],
      reconnectionAttempts: 5
    });

    s.on('connect',       () => console.log('🟢 Socket connected'));
    s.on('connect_error', (e) => console.warn('🔴 Socket error:', e.message));

    setSocket(s);
    return () => { s.disconnect(); setSocket(null); };
  }, [currentUser]);

  return (
    <SocketContext.Provider value={{ socket }}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);
