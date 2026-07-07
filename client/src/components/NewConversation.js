import React, { useState, useEffect } from 'react';
import { ArrowLeft, Search, Users, MessageCircle } from 'lucide-react';
import { messengerService } from '../services/messengerService';
import UserItem from './UserItem';
import toast from 'react-hot-toast';

const NewConversation = ({ onBack, onConversationCreated }) => {
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationType, setConversationType] = useState('direct');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [groupName, setGroupName] = useState('');

  useEffect(() => {
    if (searchQuery) {
      loadUsers();
    }
  }, [searchQuery]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const data = await messengerService.getUsers(searchQuery);
      setUsers(data);
    } catch (error) {
      console.error('Error loading users:', error);
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleUserSelect = (user) => {
    if (conversationType === 'direct') {
      // For direct messages, immediately create conversation
      createConversation([user._id]);
    } else {
      // For group messages, add to selection
      setSelectedUsers(prev => {
        const isSelected = prev.find(u => u._id === user._id);
        if (isSelected) {
          return prev.filter(u => u._id !== user._id);
        } else {
          return [...prev, user];
        }
      });
    }
  };

  const createConversation = async (participantIds) => {
    try {
      const conversationData = {
        participantIds,
        type: conversationType,
        name: conversationType === 'group' ? groupName : undefined
      };

      const newConversation = await messengerService.createConversation(conversationData);
      onConversationCreated(newConversation);
      toast.success('Conversation created successfully!');
    } catch (error) {
      console.error('Error creating conversation:', error);
      toast.error('Failed to create conversation');
    }
  };

  const handleCreateGroup = () => {
    if (!groupName.trim()) {
      toast.error('Please enter a group name');
      return;
    }
    if (selectedUsers.length === 0) {
      toast.error('Please select at least one user');
      return;
    }
    
    const participantIds = selectedUsers.map(user => user._id);
    createConversation(participantIds);
  };

  const removeSelectedUser = (userId) => {
    setSelectedUsers(prev => prev.filter(user => user._id !== userId));
  };

  return (
    <div className="flex-1 flex flex-col bg-white">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-semibold text-gray-900">New Conversation</h1>
        </div>
      </div>

      {/* Conversation Type Selection */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex space-x-4">
          <button
            onClick={() => setConversationType('direct')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
              conversationType === 'direct'
                ? 'bg-messenger-blue text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <MessageCircle className="w-4 h-4" />
            <span>Direct Message</span>
          </button>
          <button
            onClick={() => setConversationType('group')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
              conversationType === 'group'
                ? 'bg-messenger-blue text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Group Chat</span>
          </button>
        </div>
      </div>

      {/* Group Name Input (for group conversations) */}
      {conversationType === 'group' && (
        <div className="p-4 border-b border-gray-200">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Group Name
          </label>
          <input
            type="text"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="Enter group name..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-messenger-blue focus:border-transparent"
          />
        </div>
      )}

      {/* Selected Users (for group conversations) */}
      {conversationType === 'group' && selectedUsers.length > 0 && (
        <div className="p-4 border-b border-gray-200">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Selected Users ({selectedUsers.length})
          </label>
          <div className="flex flex-wrap gap-2">
            {selectedUsers.map(user => (
              <div
                key={user._id}
                className="flex items-center space-x-2 bg-gray-100 px-3 py-1 rounded-full"
              >
                <span className="text-sm">{user.firstName} {user.lastName}</span>
                <button
                  onClick={() => removeSelectedUser(user._id)}
                  className="text-gray-500 hover:text-red-500"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
          <button
            onClick={handleCreateGroup}
            className="mt-3 bg-messenger-blue text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
          >
            Create Group
          </button>
        </div>
      )}

      {/* Search Bar */}
      <div className="p-4 border-b border-gray-200">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-messenger-blue focus:border-transparent"
          />
        </div>
      </div>

      {/* Users List */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-messenger-blue"></div>
          </div>
        ) : users.length === 0 ? (
          <div className="p-4 text-center text-gray-500">
            {searchQuery ? 'No users found' : 'Search for users to start a conversation'}
          </div>
        ) : (
          <div className="space-y-1">
            {users.map((user) => (
              <UserItem
                key={user._id}
                user={user}
                onClick={() => handleUserSelect(user)}
                isSelected={selectedUsers.find(u => u._id === user._id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default NewConversation; 