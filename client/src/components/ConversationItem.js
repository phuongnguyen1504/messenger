import React from 'react';
import { formatDistanceToNow } from 'date-fns';

const ConversationItem = ({ conversation, isSelected, onClick }) => {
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

  const getLastMessage = () => {
    if (!conversation.lastMessage) {
      return 'No messages yet';
    }
    
    const content = conversation.lastMessage.content;
    return content.length > 30 ? `${content.substring(0, 30)}...` : content;
  };

  const getAvatar = () => {
    if (conversation.type === 'group' && conversation.avatar) {
      return conversation.avatar;
    }
    
    if (conversation.otherParticipants && conversation.otherParticipants.length > 0) {
      return conversation.otherParticipants[0].avatar;
    }
    
    return null;
  };

  const getOnlineStatus = () => {
    if (conversation.type === 'group') return null;
    
    if (conversation.otherParticipants && conversation.otherParticipants.length > 0) {
      return conversation.otherParticipants[0].status === 'online';
    }
    
    return false;
  };

  const isOnline = getOnlineStatus();

  return (
    <div
      onClick={onClick}
      className={`flex items-center space-x-3 p-3 cursor-pointer transition-colors hover:bg-gray-50 ${
        isSelected ? 'bg-messenger-blue bg-opacity-10 border-r-2 border-messenger-blue' : ''
      }`}
    >
      {/* Avatar */}
      <div className="relative flex-shrink-0">
        <img
          src={getAvatar() || `https://ui-avatars.com/api/?name=${getConversationName()}&background=0084ff&color=fff`}
          alt={getConversationName()}
          className="w-12 h-12 rounded-full object-cover"
        />
        {isOnline && (
          <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-gray-900 truncate">
            {getConversationName()}
          </h3>
          {conversation.lastMessageAt && (
            <span className="text-xs text-gray-500">
              {formatDistanceToNow(new Date(conversation.lastMessageAt), { addSuffix: true })}
            </span>
          )}
        </div>
        
        <div className="flex items-center justify-between mt-1">
          <p className="text-sm text-gray-600 truncate">
            {getLastMessage()}
          </p>
          
          {conversation.unreadCount > 0 && (
            <div className="flex-shrink-0 ml-2">
              <span className="inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-messenger-blue rounded-full">
                {conversation.unreadCount}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ConversationItem; 