const express = require('express');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Get user's conversations
router.get('/', auth, async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
      isActive: true
    })
    .populate('participants', 'username firstName lastName avatar status lastSeen')
    .populate('lastMessage')
    .populate('createdBy', 'username firstName lastName')
    .sort({ lastMessageAt: -1 });

    // Format conversations with additional data
    const formattedConversations = conversations.map(conv => {
      const otherParticipants = conv.participants.filter(
        p => p._id.toString() !== req.user._id.toString()
      );
      
      return {
        ...conv.toConversationResponse(),
        otherParticipants,
        unreadCount: conv.unreadCount.get(req.user._id.toString()) || 0
      };
    });

    res.json({ conversations: formattedConversations });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create new conversation
router.post('/', auth, async (req, res) => {
  try {
    const { participantIds, type = 'direct', name } = req.body;

    if (!participantIds || participantIds.length === 0) {
      return res.status(400).json({ message: 'At least one participant is required' });
    }

    // For direct messages, ensure only 2 participants
    if (type === 'direct' && participantIds.length !== 1) {
      return res.status(400).json({ message: 'Direct conversations must have exactly 2 participants' });
    }

    // Check if direct conversation already exists
    if (type === 'direct') {
      const existingConversation = await Conversation.findOne({
        type: 'direct',
        participants: { $all: [req.user._id, ...participantIds] },
        isActive: true
      });

      if (existingConversation) {
        return res.json({ 
          message: 'Conversation already exists',
          conversation: existingConversation
        });
      }
    }

    // Create new conversation
    const conversation = new Conversation({
      participants: [req.user._id, ...participantIds],
      type,
      name: type === 'group' ? name : undefined,
      createdBy: req.user._id,
      admins: type === 'group' ? [req.user._id] : []
    });

    await conversation.save();

    // Populate conversation data
    await conversation.populate('participants', 'username firstName lastName avatar status lastSeen');
    await conversation.populate('createdBy', 'username firstName lastName');

    res.status(201).json({
      message: 'Conversation created successfully',
      conversation: conversation.toConversationResponse()
    });
  } catch (error) {
    console.error('Create conversation error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get specific conversation
router.get('/:id', auth, async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id)
      .populate('participants', 'username firstName lastName avatar status lastSeen')
      .populate('lastMessage')
      .populate('createdBy', 'username firstName lastName')
      .populate('admins', 'username firstName lastName');

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    if (!conversation.isParticipant(req.user._id)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const otherParticipants = conversation.participants.filter(
      p => p._id.toString() !== req.user._id.toString()
    );

    res.json({
      conversation: {
        ...conversation.toConversationResponse(),
        otherParticipants,
        unreadCount: conversation.unreadCount.get(req.user._id.toString()) || 0
      }
    });
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update conversation
router.put('/:id', auth, async (req, res) => {
  try {
    const { name, avatar } = req.body;
    const conversation = await Conversation.findById(req.params.id);

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    if (!conversation.isParticipant(req.user._id)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Only group conversations can be updated
    if (conversation.type !== 'group') {
      return res.status(400).json({ message: 'Only group conversations can be updated' });
    }

    // Only admins can update group settings
    if (!conversation.isAdmin(req.user._id)) {
      return res.status(403).json({ message: 'Only admins can update group settings' });
    }

    const updates = {};
    if (name) updates.name = name;
    if (avatar) updates.avatar = avatar;

    const updatedConversation = await Conversation.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    )
    .populate('participants', 'username firstName lastName avatar status lastSeen')
    .populate('createdBy', 'username firstName lastName')
    .populate('admins', 'username firstName lastName');

    res.json({
      message: 'Conversation updated successfully',
      conversation: updatedConversation.toConversationResponse()
    });
  } catch (error) {
    console.error('Update conversation error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Leave conversation
router.post('/:id/leave', auth, async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id);

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    if (!conversation.isParticipant(req.user._id)) {
      return res.status(403).json({ message: 'You are not a participant of this conversation' });
    }

    // Remove user from conversation
    await conversation.removeParticipant(req.user._id);

    // If no participants left, deactivate conversation
    if (conversation.participants.length === 0) {
      conversation.isActive = false;
      await conversation.save();
    }

    res.json({ message: 'Left conversation successfully' });
  } catch (error) {
    console.error('Leave conversation error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add participant to group conversation
router.post('/:id/participants', auth, async (req, res) => {
  try {
    const { userId } = req.body;
    const conversation = await Conversation.findById(req.params.id);

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    if (conversation.type !== 'group') {
      return res.status(400).json({ message: 'Can only add participants to group conversations' });
    }

    if (!conversation.isAdmin(req.user._id)) {
      return res.status(403).json({ message: 'Only admins can add participants' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await conversation.addParticipant(userId);

    res.json({ message: 'Participant added successfully' });
  } catch (error) {
    console.error('Add participant error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Remove participant from group conversation
router.delete('/:id/participants/:userId', auth, async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id);

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    if (conversation.type !== 'group') {
      return res.status(400).json({ message: 'Can only remove participants from group conversations' });
    }

    if (!conversation.isAdmin(req.user._id)) {
      return res.status(403).json({ message: 'Only admins can remove participants' });
    }

    await conversation.removeParticipant(req.params.userId);

    res.json({ message: 'Participant removed successfully' });
  } catch (error) {
    console.error('Remove participant error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router; 