const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');

const socketHandler = (io) => {
  // Store online users
  const onlineUsers = new Map();

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret');
      const user = await User.findById(decoded.userId).select('-password');
      
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = user._id.toString();
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', async (socket) => {
    console.log(`User connected: ${socket.user.username}`);

    // Add user to online users
    onlineUsers.set(socket.userId, {
      socketId: socket.id,
      user: socket.user
    });

    // Update user status to online
    await User.findByIdAndUpdate(socket.userId, {
      status: 'online',
      lastSeen: new Date()
    });

    // Join user to their conversations
    const conversations = await Conversation.find({
      participants: socket.userId,
      isActive: true
    });

    conversations.forEach(conversation => {
      socket.join(conversation._id.toString());
    });

    // Emit user online status to all connected users
    socket.broadcast.emit('user_online', {
      userId: socket.userId,
      user: socket.user.getPublicProfile()
    });

    // Send online users list to the connected user
    const onlineUsersList = Array.from(onlineUsers.values()).map(({ user }) => 
      user.getPublicProfile()
    );
    socket.emit('online_users', onlineUsersList);

    // Handle new message
    socket.on('send_message', async (data) => {
      try {
        console.log('Received message data:', JSON.stringify(data, null, 2));
        const { conversationId, content, messageType = 'text', replyTo, attachments } = data;

        // Check if user is participant of the conversation
        const conversation = await Conversation.findById(conversationId);
        if (!conversation || !conversation.isParticipant(socket.userId)) {
          return socket.emit('error', { message: 'Access denied' });
        }

        console.log('Attachments type:', typeof attachments);
        console.log('Attachments value:', attachments);
        console.log('Is Array:', Array.isArray(attachments));
        
        // Handle attachments - could be string or array
        let processedAttachments = [];
        if (attachments) {
          if (Array.isArray(attachments)) {
            processedAttachments = attachments;
          } else if (typeof attachments === 'string') {
            try {
              // Try to parse as JSON if it's a string
              processedAttachments = JSON.parse(attachments);
            } catch (e) {
              console.log('Failed to parse attachments as JSON:', e.message);
              // Try to extract array from string representation
              try {
                // Remove newlines and extra spaces
                const cleanString = attachments.replace(/\n/g, '').replace(/\s+/g, ' ');
                // Try to evaluate as JavaScript array
                processedAttachments = eval(cleanString);
                console.log('Successfully parsed attachments using eval');
              } catch (evalError) {
                console.log('Failed to parse attachments using eval:', evalError.message);
                processedAttachments = [];
              }
            }
          }
        }
        
        console.log('Processed attachments:', processedAttachments);
        
        // Validate file sizes
        const maxFileSize = 5 * 1024 * 1024; // 5MB
        for (const attachment of processedAttachments) {
          if (attachment.size && attachment.size > maxFileSize) {
            socket.emit('send_message_error', { 
              message: `File ${attachment.filename} quá lớn! Kích thước tối đa là 5MB.` 
            });
            return;
          }
        }
        
        // Create new message
        const message = new Message({
          conversationId,
          sender: socket.userId,
          content: content || '',
          messageType,
          replyTo,
          attachments: processedAttachments
        });

        await message.save();

        // Update conversation's last message using findOneAndUpdate to avoid race conditions
        await Conversation.findByIdAndUpdate(conversationId, {
          lastMessage: message._id,
          lastMessageAt: new Date(),
          $inc: Object.fromEntries(
            conversation.participants
              .filter(participantId => participantId.toString() !== socket.userId)
              .map(participantId => [`unreadCount.${participantId}`, 1])
          )
        });

        // Populate message data
        await message.populate('sender', 'username firstName lastName avatar');
        if (replyTo) {
          await message.populate('replyTo');
        }

        // Emit message to all participants in the conversation
        io.to(conversationId).emit('new_message', {
          message: message.toMessageResponse(),
          conversationId
        });

        // Emit conversation update to participants
        const conversationUpdate = {
          conversationId,
          lastMessage: message.toMessageResponse(),
          lastMessageAt: conversation.lastMessageAt,
          unreadCount: Object.fromEntries(conversation.unreadCount)
        };

        conversation.participants.forEach(participantId => {
          if (participantId.toString() !== socket.userId) {
            io.to(onlineUsers.get(participantId.toString())?.socketId).emit('conversation_updated', conversationUpdate);
          }
        });

      } catch (error) {
        console.error('Send message error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle typing indicator
    socket.on('typing_start', async (data) => {
      try {
        const { conversationId } = data;
        
        // Check if user is participant of the conversation
        const conversation = await Conversation.findById(conversationId);
        if (!conversation || !conversation.isParticipant(socket.userId)) {
          return;
        }

        // Emit typing indicator to other participants
        socket.to(conversationId).emit('user_typing', {
          conversationId,
          userId: socket.userId,
          username: socket.user.username
        });
      } catch (error) {
        console.error('Typing start error:', error);
      }
    });

    socket.on('typing_stop', async (data) => {
      try {
        const { conversationId } = data;
        
        // Check if user is participant of the conversation
        const conversation = await Conversation.findById(conversationId);
        if (!conversation || !conversation.isParticipant(socket.userId)) {
          return;
        }

        // Emit typing stop to other participants
        socket.to(conversationId).emit('user_stopped_typing', {
          conversationId,
          userId: socket.userId
        });
      } catch (error) {
        console.error('Typing stop error:', error);
      }
    });

    // Handle message read
    socket.on('mark_message_read', async (data) => {
      try {
        const { messageId } = data;
        
        const message = await Message.findById(messageId);
        if (!message) {
          return socket.emit('error', { message: 'Message not found' });
        }

        // Check if user is participant of the conversation
        const conversation = await Conversation.findById(message.conversationId);
        if (!conversation || !conversation.isParticipant(socket.userId)) {
          return socket.emit('error', { message: 'Access denied' });
        }

        await message.markAsRead(socket.userId);

        // Emit message read to conversation participants
        io.to(message.conversationId.toString()).emit('message_read', {
          messageId,
          readBy: socket.userId,
          readAt: new Date()
        });

      } catch (error) {
        console.error('Mark message read error:', error);
        socket.emit('error', { message: 'Failed to mark message as read' });
      }
    });

    // Handle join conversation
    socket.on('join_conversation', (conversationId) => {
      socket.join(conversationId);
      console.log(`User ${socket.user.username} joined conversation ${conversationId}`);
    });

    // Handle leave conversation
    socket.on('leave_conversation', (conversationId) => {
      socket.leave(conversationId);
      console.log(`User ${socket.user.username} left conversation ${conversationId}`);
    });

    // Handle disconnect
    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${socket.user.username}`);

      // Remove user from online users
      onlineUsers.delete(socket.userId);

      // Update user status to offline
      await User.findByIdAndUpdate(socket.userId, {
        status: 'offline',
        lastSeen: new Date()
      });

      // Emit user offline status to all connected users
      socket.broadcast.emit('user_offline', {
        userId: socket.userId,
        user: socket.user.getPublicProfile()
      });
    });
  });

  return io;
};

module.exports = socketHandler; 