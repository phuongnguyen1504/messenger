import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { messengerService } from '../services/messengerService';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import { ArrowLeft, MoreVertical } from 'lucide-react';
import toast from 'react-hot-toast';

const ChatArea = ({ conversation, onBack }) => {
  const { user } = useAuth();
  const { socket, joinConversation, leaveConversation } = useSocket();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const messagesEndRef = useRef(null);
  const receivedMessageIds = useRef(new Set());

  useEffect(() => {
    if (conversation) {
      // Clear received message IDs for new conversation
      receivedMessageIds.current.clear();
      console.log('Cleared received message IDs for conversation:', conversation._id);
      loadMessages();
      joinConversation(conversation._id);
    }

    return () => {
      if (conversation) {
        leaveConversation(conversation._id);
        // Clear received message IDs when leaving conversation
        receivedMessageIds.current.clear();
      }
    };
  }, [conversation]);

  useEffect(() => {
    if (socket) {
      socket.on('new_message', handleNewMessage);
      socket.on('message_read', handleMessageRead);
      socket.on('user_typing', handleUserTyping);
      socket.on('user_stopped_typing', handleUserStoppedTyping);
      socket.on('send_message_error', handleSendMessageError);

      return () => {
        socket.off('new_message', handleNewMessage);
        socket.off('message_read', handleMessageRead);
        socket.off('user_typing', handleUserTyping);
        socket.off('user_stopped_typing', handleUserStoppedTyping);
        socket.off('send_message_error', handleSendMessageError);
      };
    }
  }, [socket, conversation]);

  const loadMessages = async () => {
    if (!conversation) return;

    try {
      setLoading(true);
      const response = await messengerService.getMessages(conversation._id, page);
      console.log('Loaded messages:', response.messages.length);
      setMessages(prev => {
        const newMessages = [...response.messages, ...prev];
        console.log('Total messages in conversation:', newMessages.length);
        return newMessages;
      });
      setHasMore(response.hasMore);
    } catch (error) {
      console.error('Error loading messages:', error);
      toast.error('Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  const handleNewMessage = (data) => {
    if (data.conversationId === conversation._id) {
      // Check if we already received this message
      if (receivedMessageIds.current.has(data.message._id)) {
        console.log('Duplicate message received, ignoring:', data.message._id);
        return;
      }
      
      receivedMessageIds.current.add(data.message._id);
      console.log('New message received:', data.message._id, data.message.content);
      
      setMessages(prev => {
        // Remove ALL pending messages from the same sender
        const filteredMessages = prev.filter(msg => 
          !(msg.pending && msg.sender._id === data.message.sender._id)
        );
        
        // Check if message already exists in the list
        const messageExists = filteredMessages.some(msg => msg._id === data.message._id);
        if (messageExists) {
          console.log('Message already exists in list, ignoring');
          return filteredMessages;
        }
        
        // Add new message at the end
        return [...filteredMessages, data.message];
      });
      scrollToBottom();
    }
  };

  const handleMessageRead = (data) => {
    setMessages(prev => 
      prev.map(msg => 
        msg._id === data.messageId 
          ? { ...msg, readBy: [...(msg.readBy || []), { user: data.readBy, readAt: data.readAt }] }
          : msg
      )
    );
  };

  const handleUserTyping = (data) => {
    // Handle typing indicator
    console.log(`${data.username} is typing...`);
  };

  const handleUserStoppedTyping = (data) => {
    // Handle typing stop
    console.log(`${data.userId} stopped typing`);
  };

  const handleSendMessageError = (error) => {
    console.error('Send message error:', error);
    toast.error(error.message || 'Failed to send message');
    
    // Remove any pending messages
    setMessages(prev => prev.filter(msg => !msg.pending));
  };

  const handleSendMessage = async (content, messageType = 'text', attachments = []) => {
    if (!content.trim() && attachments.length === 0) return;

    try {
      const messageData = {
        conversationId: conversation._id,
        content: content.trim(),
        messageType,
        attachments
      };

      // Create optimistic message
      const tempMessage = {
        _id: `temp_${Date.now()}_${Math.random()}`,
        conversationId: conversation._id,
        sender: user,
        content: content.trim(),
        messageType,
        attachments,
        createdAt: new Date(),
        pending: true
      };

      // Add optimistic message to UI (avoid duplicates)
      setMessages(prev => {
        // Check if we already have a pending message from this user
        const hasPending = prev.some(msg => 
          msg.pending && msg.sender._id === user._id
        );
        
        if (hasPending) {
          console.log('Already have pending message, not adding another');
          return prev;
        }
        
        console.log('Adding optimistic message:', tempMessage._id);
        return [...prev, tempMessage];
      });
      scrollToBottom();

      // Send via socket
      socket.emit('send_message', messageData);

      // Fallback: remove optimistic message after 5 seconds if no response
      setTimeout(() => {
        setMessages(prev => prev.filter(msg => msg._id !== tempMessage._id));
      }, 5000);

    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadMoreMessages = () => {
    if (hasMore && !loading) {
      setPage(prev => prev + 1);
      loadMessages();
    }
  };

  const getConversationName = () => {
    if (conversation.type === 'group' && conversation.name) {
      return conversation.name;
    }
    
    if (conversation.otherParticipants && conversation.otherParticipants.length > 0) {
      const participant = conversation.otherParticipants[0];
      return `${participant.firstName} ${participant.lastName}`;
    }
    
    return 'Unknown User';
  };

  const getConversationAvatar = () => {
    if (conversation.type === 'group' && conversation.avatar) {
      return conversation.avatar;
    }
    
    if (conversation.otherParticipants && conversation.otherParticipants.length > 0) {
      return conversation.otherParticipants[0].avatar;
    }
    
    return null;
  };

  return (
    <div className="flex-1 flex flex-col bg-white h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 flex-shrink-0">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          
          <div className="flex items-center space-x-3">
            <img
              src={getConversationAvatar() || `https://ui-avatars.com/api/?name=${getConversationName()}&background=0084ff&color=fff`}
              alt={getConversationName()}
              className="w-10 h-10 rounded-full object-cover"
            />
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                {getConversationName()}
              </h2>
              {conversation.type === 'direct' && conversation.otherParticipants?.[0]?.status && (
                <p className="text-sm text-gray-500">
                  {conversation.otherParticipants[0].status === 'online' ? 'Online' : 'Offline'}
                </p>
              )}
            </div>
          </div>
        </div>

        <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors">
          <MoreVertical className="w-5 h-5" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto min-h-0">
        <MessageList
          messages={messages}
          currentUser={user}
          onLoadMore={loadMoreMessages}
          hasMore={hasMore}
          loading={loading}
        />
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="flex-shrink-0">
        <MessageInput onSendMessage={handleSendMessage} />
      </div>
    </div>
  );
};

export default ChatArea; 