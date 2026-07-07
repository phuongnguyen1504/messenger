const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }],
  type: {
    type: String,
    enum: ['direct', 'group'],
    default: 'direct'
  },
  name: {
    type: String,
    trim: true,
    maxlength: 100
  },
  avatar: {
    type: String
  },
  lastMessage: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },
  lastMessageAt: {
    type: Date,
    default: Date.now
  },
  unreadCount: {
    type: Map,
    of: Number,
    default: new Map()
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  admins: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  settings: {
    allowNewMembers: {
      type: Boolean,
      default: true
    },
    onlyAdminsCanSendMessages: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true
});

// Index for efficient querying
conversationSchema.index({ participants: 1 });
conversationSchema.index({ lastMessageAt: -1 });

// Virtual for conversation title
conversationSchema.virtual('title').get(function() {
  if (this.type === 'group' && this.name) {
    return this.name;
  }
  return 'Direct Message'; // Will be populated with participant names in queries
});

// Method to check if user is participant
conversationSchema.methods.isParticipant = function(userId) {
  return this.participants.some(participant => 
    participant.toString() === userId.toString()
  );
};

// Method to check if user is admin
conversationSchema.methods.isAdmin = function(userId) {
  return this.admins.some(admin => 
    admin.toString() === userId.toString()
  );
};

// Method to add participant
conversationSchema.methods.addParticipant = function(userId) {
  if (!this.isParticipant(userId)) {
    this.participants.push(userId);
    this.unreadCount.set(userId.toString(), 0);
  }
  return this.save();
};

// Method to remove participant
conversationSchema.methods.removeParticipant = function(userId) {
  this.participants = this.participants.filter(
    participant => participant.toString() !== userId.toString()
  );
  this.unreadCount.delete(userId.toString());
  return this.save();
};

// Method to increment unread count for a user
conversationSchema.methods.incrementUnreadCount = function(userId) {
  const currentCount = this.unreadCount.get(userId.toString()) || 0;
  this.unreadCount.set(userId.toString(), currentCount + 1);
  return this.save();
};

// Method to reset unread count for a user
conversationSchema.methods.resetUnreadCount = function(userId) {
  this.unreadCount.set(userId.toString(), 0);
  return this.save();
};

// Method to get conversation for API response
conversationSchema.methods.toConversationResponse = function() {
  return {
    _id: this._id,
    participants: this.participants,
    type: this.type,
    name: this.name,
    avatar: this.avatar,
    lastMessage: this.lastMessage,
    lastMessageAt: this.lastMessageAt,
    unreadCount: Object.fromEntries(this.unreadCount),
    isActive: this.isActive,
    createdBy: this.createdBy,
    admins: this.admins,
    settings: this.settings,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt
  };
};

module.exports = mongoose.model('Conversation', conversationSchema); 