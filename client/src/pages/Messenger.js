import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import Sidebar from '../components/Sidebar';
import ChatArea from '../components/ChatArea';
import UserProfile from '../components/UserProfile';
import NewConversation from '../components/NewConversation';
import { LogOut, Settings, Plus } from 'lucide-react';

const Messenger = () => {
  const { user, logout } = useAuth();
  const { isConnected } = useSocket();
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [showUserProfile, setShowUserProfile] = useState(false);
  const [showNewConversation, setShowNewConversation] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const handleLogout = async () => {
    await logout();
  };

  const handleConversationSelect = (conversation) => {
    setSelectedConversation(conversation);
    setShowUserProfile(false);
    setShowNewConversation(false);
  };

  const handleNewConversation = () => {
    setShowNewConversation(true);
    setShowUserProfile(false);
    setSelectedConversation(null);
  };

  const handleUserProfile = () => {
    setShowUserProfile(true);
    setShowNewConversation(false);
    setSelectedConversation(null);
  };

  return (
    <div className="h-screen flex bg-gray-100">
      {/* Sidebar */}
      <div className={`${sidebarCollapsed ? 'w-16' : 'w-80'} bg-white border-r border-gray-200 flex flex-col transition-all duration-300`}>
        {/* Header */}
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          {!sidebarCollapsed && (
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-messenger-blue rounded-full flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
                </svg>
              </div>
              <h1 className="text-xl font-bold text-gray-900">Messenger</h1>
            </div>
          )}
          
          <div className="flex items-center space-x-2">
            <button
              onClick={handleNewConversation}
              className="p-2 text-gray-600 hover:text-messenger-blue hover:bg-gray-100 rounded-lg transition-colors"
              title="New conversation"
            >
              <Plus className="w-5 h-5" />
            </button>
            <button
              onClick={handleUserProfile}
              className="p-2 text-gray-600 hover:text-messenger-blue hover:bg-gray-100 rounded-lg transition-colors"
              title="Profile"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button
              onClick={handleLogout}
              className="p-2 text-gray-600 hover:text-red-500 hover:bg-gray-100 rounded-lg transition-colors"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Connection Status */}
        <div className="px-4 py-2">
          <div className={`flex items-center space-x-2 text-sm ${isConnected ? 'text-green-600' : 'text-red-600'}`}>
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
            {!sidebarCollapsed && (
              <span>{isConnected ? 'Connected' : 'Disconnected'}</span>
            )}
          </div>
        </div>

        {/* Sidebar Content */}
        <Sidebar
          selectedConversation={selectedConversation}
          onConversationSelect={handleConversationSelect}
          collapsed={sidebarCollapsed}
        />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-h-0">
        {showUserProfile ? (
          <UserProfile onBack={() => setShowUserProfile(false)} />
        ) : showNewConversation ? (
          <NewConversation 
            onBack={() => setShowNewConversation(false)}
            onConversationCreated={handleConversationSelect}
          />
        ) : selectedConversation ? (
          <ChatArea 
            conversation={selectedConversation}
            onBack={() => setSelectedConversation(null)}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <div className="w-16 h-16 bg-messenger-blue rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome to Messenger</h2>
              <p className="text-gray-600 mb-6">Select a conversation to start messaging</p>
              <button
                onClick={handleNewConversation}
                className="bg-messenger-blue text-white px-6 py-2 rounded-lg hover:bg-blue-600 transition-colors"
              >
                Start a new conversation
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Messenger; 