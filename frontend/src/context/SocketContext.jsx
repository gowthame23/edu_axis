import { createContext, useContext, useEffect, useState } from 'react';
import io from 'socket.io-client';
import { useAuth } from './AuthContext';
import { getSocketBaseUrl } from '../config/runtime';

const SocketContext = createContext(null);

export const useSocket = () => {
  return useContext(SocketContext);
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      // Connect with the login cookie; the server checks it and picks the rooms
      const newSocket = io(getSocketBaseUrl(), { withCredentials: true });

      setSocket(newSocket);

      newSocket.on('connect', () => {});

      newSocket.on('disconnect', () => {});

      // Cleanup on component unmount
      return () => {
        newSocket.off('connect');
        newSocket.off('disconnect');
        newSocket.close();
      };
    } else {
      // If there is no user, disconnect any existing socket
      if (socket) {
        socket.close();
        setSocket(null);
      }
    }
  }, [user]);

  return (
    <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>
  );
};
