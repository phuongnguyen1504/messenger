const express = require('express');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Get all users (for search/add contacts)
router.get('/', auth, async (req, res) => {
  try {
    const { search, limit = 20 } = req.query;
    
    let query = {
      _id: { $ne: req.user._id }, // Exclude current user
      status: { $ne: 'deleted' }
    };

    if (search) {
      query.$or = [
        { username: { $regex: search, $options: 'i' } },
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .select('username firstName lastName avatar status lastSeen bio')
      .limit(parseInt(limit))
      .sort({ status: -1, lastSeen: -1 });

    res.json({ users });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get specific user profile
router.get('/:id', auth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('username firstName lastName avatar status lastSeen bio createdAt');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user: user.getPublicProfile() });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add user to contacts
router.post('/:id/contact', auth, async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (targetUser._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot add yourself to contacts' });
    }

    // Check if already in contacts
    if (req.user.contacts.includes(targetUser._id)) {
      return res.status(400).json({ message: 'User already in contacts' });
    }

    // Add to contacts
    req.user.contacts.push(targetUser._id);
    await req.user.save();

    res.json({ 
      message: 'User added to contacts',
      user: targetUser.getPublicProfile()
    });
  } catch (error) {
    console.error('Add contact error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Remove user from contacts
router.delete('/:id/contact', auth, async (req, res) => {
  try {
    req.user.contacts = req.user.contacts.filter(
      contactId => contactId.toString() !== req.params.id
    );
    await req.user.save();

    res.json({ message: 'User removed from contacts' });
  } catch (error) {
    console.error('Remove contact error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's contacts
router.get('/contacts/list', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('contacts', 'username firstName lastName avatar status lastSeen bio');

    res.json({ contacts: user.contacts });
  } catch (error) {
    console.error('Get contacts error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Block user
router.post('/:id/block', auth, async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (targetUser._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot block yourself' });
    }

    // Add to blocked users
    if (!req.user.blockedUsers.includes(targetUser._id)) {
      req.user.blockedUsers.push(targetUser._id);
      await req.user.save();
    }

    res.json({ message: 'User blocked successfully' });
  } catch (error) {
    console.error('Block user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Unblock user
router.delete('/:id/block', auth, async (req, res) => {
  try {
    req.user.blockedUsers = req.user.blockedUsers.filter(
      userId => userId.toString() !== req.params.id
    );
    await req.user.save();

    res.json({ message: 'User unblocked successfully' });
  } catch (error) {
    console.error('Unblock user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get blocked users
router.get('/blocked/list', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('blockedUsers', 'username firstName lastName avatar');

    res.json({ blockedUsers: user.blockedUsers });
  } catch (error) {
    console.error('Get blocked users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router; 