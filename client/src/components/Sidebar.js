import React, { useState, useEffect } from 'react';
import { Search, MessageCircle, Users } from 'lucide-react';
import { messengerService } from '../services/messengerService';
import ConversationItem from './ConversationItem';
import UserItem from './UserItem';
import toast from 'react-hot-toast';

const Sidebar = ({ selectedConversation, onConversationSelect, collapsed }) => {
  const [activeTab, setActiveTab] = useState('conversations');
  const [conversations, setConversations] = useState([]);
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (activeTab === 'users' && searchQuery) {
      loadUsers();
    }
  }, [activeTab, searchQuery]);

  const loadConversations = async () => {
    try {
      setLoading(true);
      const data = await messengerService.getConversations();
      setConversations(data);
    } catch (error) {
      console.error('Error loading conversations:', error);
      toast.error('Failed to load conversations');
    } finally {
      setLoading(false);
    }
  };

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

  const handleUserSelect = async (user) => {
    try {
      // Check if conversation already exists
      const existingConversation = conversations.find(conv => 
        conv.type === 'direct' && 
        conv.otherParticipants?.some(p => p._id === user._id)
      );

      if (existingConversation) {
        onConversationSelect(existingConversation);
      } else {
        // Create new conversation
        const newConversation = await messengerService.createConversation({
          participantIds: [user._id],
          type: 'direct'
        });
        
        // Add to conversations list
        setConversations(prev => [newConversation, ...prev]);
        onConversationSelect(newConversation);
      }
      
      setActiveTab('conversations');
      setSearchQuery('');
    } catch (error) {
      console.error('Error creating conversation:', error);
      toast.error('Failed to create conversation');
    }
  };

  const filteredConversations = conversations.filter(conv =>
    conv.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.otherParticipants?.some(p => 
      p.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.lastName?.toLowerCase().includes(searchQuery.toLowerCase())
    )
  );

  if (collapsed) {
    return (
      <div className="flex-1 flex flex-col">
        <div className="flex flex-col space-y-2 p-2">
          <button
            onClick={() => setActiveTab('conversations')}
            className={`p-2 rounded-lg transition-colors ${
              activeTab === 'conversations' 
                ? 'bg-messenger-blue text-white' 
                : 'text-gray-600 hover:bg-gray-100'
            }`}
            title="Conversations"
          >
            <MessageCircle className="w-5 h-5" />
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`p-2 rounded-lg transition-colors ${
              activeTab === 'users' 
                ? 'bg-messenger-blue text-white' 
                : 'text-gray-600 hover:bg-gray-100'
            }`}
            title="Users"
          >
            <Users className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Search Bar */}
      <div className="p-4 border-b border-gray-200 flex-shrink-0">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder={activeTab === 'conversations' ? 'Search conversations...' : 'Search users...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-messenger-blue focus:border-transparent"
          />
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-gray-200 flex-shrink-0">
        <button
          onClick={() => setActiveTab('conversations')}
          className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
            activeTab === 'conversations'
              ? 'text-messenger-blue border-b-2 border-messenger-blue'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center justify-center space-x-2">
            <MessageCircle className="w-4 h-4" />
            <span>Conversations</span>
          </div>
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
            activeTab === 'users'
              ? 'text-messenger-blue border-b-2 border-messenger-blue'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center justify-center space-x-2">
            <Users className="w-4 h-4" />
            <span>Users</span>
          </div>
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-messenger-blue"></div>
          </div>
        ) : activeTab === 'conversations' ? (
          <div className="space-y-1">
            {filteredConversations.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                {searchQuery ? 'No conversations found' : 'No conversations yet'}
              </div>
            ) : (
              filteredConversations.map((conversation) => (
                <ConversationItem
                  key={conversation._id}
                  conversation={conversation}
                  isSelected={selectedConversation?._id === conversation._id}
                  onClick={() => onConversationSelect(conversation)}
                />
              ))
            )}
          </div>
        ) : (
          <div className="space-y-1">
            {users.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                {searchQuery ? 'No users found' : 'Search for users to start a conversation'}
              </div>
            ) : (
              users.map((user) => (
                <UserItem
                  key={user._id}
                  user={user}
                  onClick={() => handleUserSelect(user)}
                />
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Sidebar; 