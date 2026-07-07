const express = require('express');
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Get messages for a conversation
router.get('/:conversationId', auth, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    // Check if user is participant of the conversation
    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.isParticipant(req.user._id)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Get messages with pagination
    const messages = await Message.find({
      conversationId,
      deleted: false
    })
    .populate('sender', 'username firstName lastName avatar')
    .populate('replyTo')
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .skip((parseInt(page) - 1) * parseInt(limit));

    // Reset unread count for this user
    await conversation.resetUnreadCount(req.user._id);

    res.json({
      messages: messages.reverse(),
      hasMore: messages.length === parseInt(limit)
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Send a new message
router.post('/', auth, async (req, res) => {
  try {
    const { conversationId, content, messageType = 'text', replyTo, attachments } = req.body;

    // Check if user is participant of the conversation
    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.isParticipant(req.user._id)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Check if conversation is active
    if (!conversation.isActive) {
      return res.status(400).json({ message: 'Conversation is not active' });
    }

    // Create new message
    const message = new Message({
      conversationId,
      sender: req.user._id,
      content,
      messageType,
      replyTo,
      attachments: attachments || []
    });

    await message.save();

    // Update conversation's last message
    conversation.lastMessage = message._id;
    conversation.lastMessageAt = new Date();
    
    // Increment unread count for other participants
    conversation.participants.forEach(participantId => {
      if (participantId.toString() !== req.user._id.toString()) {
        conversation.incrementUnreadCount(participantId);
      }
    });

    await conversation.save();

    // Populate message data
    await message.populate('sender', 'username firstName lastName avatar');
    if (replyTo) {
      await message.populate('replyTo');
    }

    res.status(201).json({
      message: 'Message sent successfully',
      messageData: message.toMessageResponse()
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Mark message as read
router.put('/:id/read', auth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Check if user is participant of the conversation
    const conversation = await Conversation.findById(message.conversationId);
    if (!conversation || !conversation.isParticipant(req.user._id)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await message.markAsRead(req.user._id);

    res.json({ message: 'Message marked as read' });
  } catch (error) {
    console.error('Mark message as read error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Edit message
router.put('/:id', auth, async (req, res) => {
  try {
    const { content } = req.body;
    const message = await Message.findById(req.params.id);

    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Check if user is the sender
    if (message.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only edit your own messages' });
    }

    // Check if message is not too old (e.g., 15 minutes)
    const timeDiff = Date.now() - message.createdAt.getTime();
    if (timeDiff > 15 * 60 * 1000) {
      return res.status(400).json({ message: 'Messages can only be edited within 15 minutes' });
    }

    message.content = content;
    message.edited = true;
    message.editedAt = new Date();

    await message.save();

    res.json({
      message: 'Message updated successfully',
      messageData: message.toMessageResponse()
    });
  } catch (error) {
    console.error('Edit message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete message
router.delete('/:id', auth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);

    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Check if user is the sender or admin
    const conversation = await Conversation.findById(message.conversationId);
    const isSender = message.sender.toString() === req.user._id.toString();
    const isAdmin = conversation && conversation.isAdmin(req.user._id);

    if (!isSender && !isAdmin) {
      return res.status(403).json({ message: 'You can only delete your own messages' });
    }

    // Soft delete the message
    message.deleted = true;
    message.deletedAt = new Date();
    await message.save();

    res.json({ message: 'Message deleted successfully' });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Search messages
router.get('/search/:conversationId', auth, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { query, page = 1, limit = 20 } = req.query;

    if (!query) {
      return res.status(400).json({ message: 'Search query is required' });
    }

    // Check if user is participant of the conversation
    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.isParticipant(req.user._id)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Search messages
    const messages = await Message.find({
      conversationId,
      content: { $regex: query, $options: 'i' },
      deleted: false
    })
    .populate('sender', 'username firstName lastName avatar')
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .skip((parseInt(page) - 1) * parseInt(limit));

    res.json({
      messages: messages.reverse(),
      hasMore: messages.length === parseInt(limit)
    });
  } catch (error) {
    console.error('Search messages error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router; 