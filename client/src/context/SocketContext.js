import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const { user, token } = useAuth();
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [joinedConversations, setJoinedConversations] = useState(new Set());

  useEffect(() => {
    // Clean up existing socket connection
    if (socket) {
      console.log('Cleaning up existing socket connection');
      socket.close();
      setSocket(null);
      setIsConnected(false);
      setOnlineUsers([]);
    }

    if (user && token) {
      console.log('Creating new socket connection for user:', user.username);
      const newSocket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
        auth: {
          token: token
        },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000
      });

      newSocket.on('connect', () => {
        console.log('Connected to server');
        setIsConnected(true);
      });

      newSocket.on('disconnect', () => {
        console.log('Disconnected from server');
        setIsConnected(false);
      });

      newSocket.on('connect_error', (error) => {
        console.error('Socket connection error:', error);
        toast.error('Connection error. Please refresh the page.');
      });

      newSocket.on('online_users', (users) => {
        setOnlineUsers(users);
      });

      newSocket.on('user_online', (data) => {
        setOnlineUsers(prev => {
          const existing = prev.find(u => u._id === data.userId);
          if (!existing) {
            return [...prev, data.user];
          }
          return prev;
        });
      });

      newSocket.on('user_offline', (data) => {
        setOnlineUsers(prev => prev.filter(u => u._id !== data.userId));
      });

      setSocket(newSocket);

      return () => {
        newSocket.close();
      };
    } else {
      if (socket) {
        socket.close();
        setSocket(null);
        setIsConnected(false);
        setOnlineUsers([]);
      }
    }
  }, [user, token]);

  const sendMessage = (messageData) => {
    if (socket && isConnected) {
      socket.emit('send_message', messageData);
    }
  };

  const joinConversation = (conversationId) => {
    if (socket && isConnected && !joinedConversations.has(conversationId)) {
      console.log('Joining conversation:', conversationId);
      socket.emit('join_conversation', conversationId);
      setJoinedConversations(prev => new Set([...prev, conversationId]));
    } else if (joinedConversations.has(conversationId)) {
      console.log('Already joined conversation:', conversationId);
    }
  };

  const leaveConversation = (conversationId) => {
    if (socket && isConnected && joinedConversations.has(conversationId)) {
      console.log('Leaving conversation:', conversationId);
      socket.emit('leave_conversation', conversationId);
      setJoinedConversations(prev => {
        const newSet = new Set(prev);
        newSet.delete(conversationId);
        return newSet;
      });
    }
  };

  const startTyping = (conversationId) => {
    if (socket && isConnected) {
      socket.emit('typing_start', { conversationId });
    }
  };

  const stopTyping = (conversationId) => {
    if (socket && isConnected) {
      socket.emit('typing_stop', { conversationId });
    }
  };

  const markMessageRead = (messageId) => {
    if (socket && isConnected) {
      socket.emit('mark_message_read', { messageId });
    }
  };

  const value = {
    socket,
    isConnected,
    onlineUsers,
    sendMessage,
    joinConversation,
    leaveConversation,
    startTyping,
    stopTyping,
    markMessageRead
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
}; 